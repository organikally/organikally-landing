import type { ReactNode } from 'react';
import StoreProviders from '@/components/store/StoreProviders';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';

// Store section chrome: customer-auth + cart providers, the site-wide header
// (its cart stays on screen) and the shared footer.
export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <StoreProviders>
      <div className="bg-market-ground has-[.club-ground]:bg-market-linen">
        <SiteHeader />
        <main id="main" className="min-h-dvh pt-4">
          {children}
        </main>
        <SiteFooter />
      </div>
    </StoreProviders>
  );
}
