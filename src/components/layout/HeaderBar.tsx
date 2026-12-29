'use client';

import { Suspense, useContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ClubSeal from '@/components/club/ClubSeal';
import { usePathname } from 'next/navigation';
import { ChevronRight, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { nav } from '@/lib/site';
import { useAuth } from '@/lib/store/auth-context';
import { CartContext, useCart } from '@/lib/store/cart-context';
import StoreProviders from '@/components/store/StoreProviders';
import StoreSearch from '@/components/store/StoreSearch';
import Wordmark from '@/components/ui/Wordmark';
import type { StoreCategory } from '@/lib/store/types';

const CLUB = '/store/membership/';

export type Note = { text: string; href: string | null };

export type Department = { label: string; href: string; thumb: string; count?: number };
type Props = {
  departments: Department[];
  categories: StoreCategory[];
  /** Short lines for the moving strip above the header. */
  notes: Note[];
};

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

/**
 * A moving strip of delivery facts, then a white card with search in the middle and the
 * site menu as pills beneath it. The card stays at the top; the pills fold away on scroll.
 */
function Bar({ departments, categories, notes }: Props) {
  const pathname = usePathname() ?? '/';
  const { itemCount, ready, openCart } = useCart();
  const { isAuthed, ready: authReady } = useAuth();
  const [panel, setPanel] = useState<'shop' | 'search' | 'menu' | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const closing = useRef<number | undefined>(undefined);

  useEffect(() => setPanel(null), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 160);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

  const hold = () => window.clearTimeout(closing.current);
  const release = () => {
    hold();
    closing.current = window.setTimeout(() => setPanel((p) => (p === 'shop' ? null : p)), 180);
  };
  const accountHref = authReady && isAuthed ? '/store/account/' : '/store/login/';
  const badge = ready && itemCount > 0;
  const inClub = pathname.startsWith('/store/membership');
  const inShop = pathname.startsWith('/store') && !inClub;
  const pill = (here: boolean) =>
    `flex h-10 items-center gap-2 rounded-full px-6 text-copy transition-colors ${
      here ? 'bg-forest text-paper' : 'bg-market-ground text-ink hover:bg-market-pista'
    }`;
  const icon =
    'relative flex h-12 min-w-12 items-center justify-center gap-2 rounded-full px-3 text-copy font-medium text-ink transition-colors hover:bg-market-ground';

  return (
    <>
      {notes.length > 0 && (
        <div className={`overflow-hidden text-paper ${inClub ? 'bg-market-rajma' : 'bg-forest'}`}>
          <div className="market-ticker flex w-max py-1.5">
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0">
                {[...notes, ...notes].map((n, i) => (
                  <li key={i} className="flex items-center text-note">
                    {n.href ? (
                      <Link
                        href={n.href}
                        tabIndex={copy === 1 ? -1 : undefined}
                        className="px-8 underline underline-offset-4"
                      >
                        {n.text}
                      </Link>
                    ) : (
                      <span className="px-8">{n.text}</span>
                    )}
                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-market-haldi" />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      )}
      {/* What the pills give up in height comes back as margin, so the page never jumps. */}
      <header
        ref={ref}
        className={`sticky top-0 z-40 transition-all duration-300 ease-brand lg:px-6 ${scrolled ? 'lg:mb-14' : 'mb-0'}`}
      >
        <div className="mx-auto max-w-[1248px] bg-white px-4 py-2 shadow-[0_8px_24px_-16px_rgba(28,25,18,0.35)] lg:rounded-b-[24px] lg:px-8 lg:py-4">
          <div className="flex items-center justify-between gap-2 lg:gap-6">
            <Link href="/" aria-label="Organikally, home" className="shrink-0">
              <Wordmark className="h-9 w-auto lg:h-11" />
            </Link>
            <div className="hidden max-w-[600px] flex-1 lg:block">
              <Suspense fallback={<div className="h-11" />}>
                <StoreSearch categories={categories} id="market-search" />
              </Suspense>
            </div>
            <div className="flex shrink-0 items-center">
              <button
                type="button"
                aria-label="Search products"
                aria-expanded={panel === 'search'}
                onClick={() => setPanel((p) => (p === 'search' ? null : 'search'))}
                className={`${icon} lg:hidden`}
              >
                <Search className="h-5 w-5" strokeWidth={1.8} />
              </button>
              <Link href={accountHref} className={`${icon} !hidden lg:!flex`}>
                <User className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                {isAuthed ? 'Account' : 'Sign in'}
              </Link>
              <button
                type="button"
                onClick={openCart}
                aria-label={`Cart${badge ? `, ${itemCount} items` : ''}`}
                className={icon}
              >
                <ShoppingBag className="h-5 w-5" strokeWidth={1.8} />
                <span className="hidden lg:inline">Cart</span>
                {badge && (
                  <span className="tnum absolute left-6 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-yellow px-1 text-xs font-bold text-ink">
                    {itemCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                aria-label="Open menu"
                aria-expanded={panel === 'menu'}
                onClick={() => setPanel('menu')}
                className={`${icon} lg:hidden`}
              >
                <Menu className="h-6 w-6" strokeWidth={1.8} />
              </button>
            </div>
          </div>

          {panel === 'search' && (
            <div className="panel-drop pb-2 pt-2 lg:hidden">
              <Suspense fallback={<div className="h-10" />}>
                <StoreSearch categories={categories} compact id="market-search-m" autoFocus />
              </Suspense>
            </div>
          )}

          {/* The pills fold away once the page moves, so the header stops taking up the screen. */}
          <nav
            aria-label="Main"
            className={`hidden justify-center gap-4 overflow-hidden transition-all duration-300 ease-brand lg:flex ${
              scrolled ? 'invisible mt-0 max-h-0' : 'mt-4 max-h-10'
            }`}
          >
            <Link
              href="/store/"
              onPointerEnter={(e) => {
                hold();
                if (e.pointerType === 'mouse') setPanel('shop');
              }}
              onPointerLeave={release}
              aria-current={inShop ? 'page' : undefined}
              className={`${pill(inShop)} font-semibold`}
            >
              Shop
              <ChevronRight
                className={`h-4 w-4 transition-transform ${panel === 'shop' ? 'rotate-90' : ''}`}
                aria-hidden="true"
              />
            </Link>
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname.startsWith(item.href) ? 'page' : undefined}
                className={
                  item.href === CLUB
                    ? `flex h-10 items-center gap-2 rounded-full pl-1.5 pr-5 text-copy font-semibold transition-colors ${inClub ? 'bg-market-rajma text-paper' : 'bg-market-geru text-market-rajma hover:bg-market-rajma hover:text-paper'}`
                    : pill(pathname.startsWith(item.href))
                }
              >
                {item.href === CLUB && <ClubSeal className="h-7 w-7" />}
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {panel === 'shop' && !scrolled && (
          <div
            onPointerEnter={hold}
            onPointerLeave={release}
            className="panel-drop absolute inset-x-0 mx-auto mt-2 hidden max-w-[1040px] rounded-[24px] bg-white p-6 shadow-lg lg:block"
          >
            <ul className="grid grid-cols-4 gap-2">
              {departments.map((d) => (
                <li key={d.href}>
                  <DepartmentLink d={d} />
                </li>
              ))}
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
    </>
  );
}

function DepartmentLink({ d }: { d: Department }) {
  return (
    <Link
      href={d.href}
      className="flex items-center gap-4 rounded-[20px] p-2 transition-colors hover:bg-surface"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={d.thumb}
        alt=""
        width={64}
        height={64}
        loading="lazy"
        className="h-16 w-16 rounded-xl object-cover"
      />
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
function PhoneMenu({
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
          <Link
            key={item.href}
            href={item.href}
            className={`flex h-14 items-center gap-3 text-title ${item.href === CLUB ? 'text-market-rajma' : 'text-ink'}`}
          >
            {item.href === CLUB && <ClubSeal className="h-9 w-9" />}
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
