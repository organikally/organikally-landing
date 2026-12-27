import type { ReactNode } from 'react';
import StoreProviders from '@/components/store/StoreProviders';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';

// Recipes live inside the store chrome — same header and cart drawer
// as /store, so "Cook it with" product cards can add to cart
// without leaving the page.
export default function RecipesLayout({ children }: { children: ReactNode }) {
  return (
    <StoreProviders>
      <SiteHeader />
      <main id="main" className="min-h-dvh bg-paper pt-4">
        {children}
      </main>
      <SiteFooter />
    </StoreProviders>
  );
}
