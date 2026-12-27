import type { ReactNode } from 'react';
import StoreProviders from '@/components/store/StoreProviders';
import SiteHeader from '@/components/layout/SiteHeader';
import FloatingCart from '@/components/store/FloatingCart';
import SiteFooter from '@/components/layout/SiteFooter';

// Recipes live inside the store chrome — same command bar, cart drawer and
// floating cart as /store, so "Cook it with" product cards can add to cart
// without leaving the page.
export default function RecipesLayout({ children }: { children: ReactNode }) {
  return (
    <StoreProviders>
      <SiteHeader />
      <main id="main" className="min-h-dvh bg-paper pt-24 md:pt-28">
        {children}
      </main>
      <FloatingCart />
      <SiteFooter />
    </StoreProviders>
  );
}
