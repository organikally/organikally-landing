'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Menu, Search, ShoppingBag, User } from 'lucide-react';
import { nav } from '@/lib/site';
import { useAuth } from '@/lib/store/auth-context';
import { useCart } from '@/lib/store/cart-context';
import StoreSearch from '@/components/store/StoreSearch';
import Wordmark from '@/components/ui/Wordmark';
import type { StoreCategory } from '@/lib/store/types';
import { DepartmentLink, PhoneMenu, type Department } from './HeaderBar';

/**
 * The shop-style header of homepage version 2: a moving strip of delivery facts, a white
 * card with search in the middle, and the same menu as everywhere else as pills beneath.
 * Must sit inside StoreProviders.
 */
export default function MarketHeader({
  departments,
  categories,
  notes,
}: {
  departments: Department[];
  categories: StoreCategory[];
  notes: string[];
}) {
  const { itemCount, ready, openCart } = useCart();
  const { isAuthed, ready: authReady } = useAuth();
  const [panel, setPanel] = useState<'shop' | 'search' | 'menu' | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const closing = useRef<number | undefined>(undefined);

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
  const pill =
    'flex h-10 items-center gap-2 rounded-full bg-market-ground px-6 text-copy text-ink transition-colors hover:bg-market-pista';
  const icon =
    'relative flex h-12 min-w-12 items-center justify-center gap-2 rounded-full px-3 text-copy font-medium text-ink transition-colors hover:bg-market-ground';

  return (
    <>
      {notes.length > 0 && (
        <div className="overflow-hidden bg-forest text-paper">
          <div className="market-ticker flex w-max py-1.5">
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0">
                {[...notes, ...notes].map((n, i) => (
                  <li key={i} className="flex items-center text-note">
                    <span className="px-8">{n}</span>
                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-market-haldi" />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      )}
      <header ref={ref} className="sticky top-0 z-40 lg:px-6">
        <div className="mx-auto max-w-[1248px] bg-white px-4 py-2 shadow-[0_8px_24px_-16px_rgba(28,25,18,0.35)] lg:rounded-b-[24px] lg:px-8 lg:py-4">
          <div className="flex items-center justify-between gap-2 lg:gap-6">
            <Link href="/" aria-label="Organikaly, home" className="shrink-0">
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
              className={`${pill} font-semibold`}
            >
              Shop
              <ChevronRight
                className={`h-4 w-4 transition-transform ${panel === 'shop' ? 'rotate-90' : ''}`}
                aria-hidden="true"
              />
            </Link>
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className={pill}>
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
