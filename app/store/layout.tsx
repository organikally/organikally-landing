import type { ReactNode } from 'react';
import StoreProviders from '@/components/store/StoreProviders';
import SiteHeader from '@/components/layout/SiteHeader';
import FloatingCart from '@/components/store/FloatingCart';
import SiteFooter from '@/components/layout/SiteFooter';

// Store section chrome: customer-auth + cart providers, the site-wide header, an
// always-in-reach cart roundel, and the shared footer. <main>'s top padding clears the
// fixed header bar.
export default function StoreLayout({ children }: { children: ReactNode }) {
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
