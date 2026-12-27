import type { ReactNode } from 'react';
import StoreProviders from '@/components/store/StoreProviders';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';

/** The frame for About, the farmer's year and how it is made: same ground and width as recipes. */
export default function StoryShell({ children }: { children: ReactNode }) {
  return (
    <StoreProviders>
      <div className="bg-market-ground">
        <SiteHeader />
        <main id="main" className="mx-auto max-w-container px-5 pb-24 pt-8 md:px-10">
          {children}
        </main>
        <SiteFooter />
      </div>
    </StoreProviders>
  );
}

/** Page title and one line under it, the same on all three pages. */
export function StoryTitle({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="text-head">{title}</h1>
      <p className="mt-4 max-w-2xl text-pretty text-lead text-ink md:text-title md:!leading-9">
        {children}
      </p>
    </header>
  );
}
