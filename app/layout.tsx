import type { Metadata } from 'next';
import { Chelsea_Market, Bricolage_Grotesque } from 'next/font/google';
import './globals.css';
import SmoothScroll from '@/components/ui/SmoothScroll';
import Analytics from '@/components/analytics/Analytics';
import { SITE_URL } from '@/lib/site';
import { getStoreContent } from '@/lib/store/api';

// Display face for headings: Chelsea Market — a warm, casual slab/display face with
// a handcrafted character. Single weight (400), no italic.
const display = Chelsea_Market({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  weight: '400',
});

// Body / paragraph face: Bricolage Grotesque — a contemporary grotesque with a
// little character, readable at text sizes; counterpart to the Chelsea Market display.
const sans = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

// SITE_URL is the single source of truth (STORE_CONTRACT §2.4) — imported from
// @/lib/site so canonical/OG/sitemap URLs cannot diverge across the app.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Organikally, Cold-Pressed Organic Mustard Oil & Pantry',
    template: '%s · Organikally',
  },
  description:
    'Cold-pressed organic yellow mustard oil (शुद्ध सरसों तेल), pulses and khand, made from organically grown seed, nothing refined out. Pure · Natural · Trusted.',
  applicationName: 'Organikally',
  // Lets Google show the large cover photo beside a result.
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
  keywords: [
    'cold-pressed mustard oil',
    'organic mustard oil',
    'yellow mustard oil',
    'kachi ghani',
    'organic dals',
    'organic khand',
    'organic pantry India',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'Organikally',
    title: 'Organikally, Cold-Pressed Organic Mustard Oil & Pantry',
    description:
      'Made from organically grown seed, cold-pressed the slow way. Mustard oil, pulses & khand.',
    images: [{ url: '/share/home.jpg', width: 1200, height: 630, alt: 'Organikally atta, dals, khand and mustard oil on a carved wooden table' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Organikally, Cold-Pressed Organic Mustard Oil & Pantry',
    description: 'Made from organically grown seed, cold-pressed the slow way.',
    images: ['/share/home.jpg'],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Staff set the counting IDs on the admin's Website screen. Empty means no banner, no scripts.
  const { tracking } = await getStoreContent();
  return (
    <html
      lang="en-IN"
      className={`${display.variable} ${sans.variable}`}
    >
      {/* The hero-film preload lives in app/page.tsx (ReactDOM.preload) — emitting it
          here made every route, including the whole /store section, contend with a
          17 MB MP4 download it never plays. */}
      <body className="bg-paper font-sans text-ink antialiased">
        <a
          href="#main"
          className="sr-only z-[100] rounded-lg bg-ink px-4 py-2 font-semibold text-paper focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <SmoothScroll />
        {children}
        <Analytics tracking={tracking} />
      </body>
    </html>
  );
}
