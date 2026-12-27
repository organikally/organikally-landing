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
      <div className="bg-market-ground">
        <SiteHeader />
        <main id="main" className="min-h-dvh pt-4">
          {children}
        </main>
        <SiteFooter />
      </div>
    </StoreProviders>
  );
}
