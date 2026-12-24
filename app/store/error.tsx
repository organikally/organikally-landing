'use client';

import Link from 'next/link';
import { ErrorPanel } from '@/components/store/ui/Notice';

// Shown when a shop page could not read from the server. It never pretends the shop is
// empty: it says what happened and lets the shopper try again.
export default function StoreError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-container px-5 py-20 md:px-10">
      <ErrorPanel
        title="The shop is not loading right now"
        message="We could not reach the store just now. Nothing is wrong with your cart or your orders. Please try again in a moment."
        onRetry={reset}
      />
      <p className="mt-6 text-center text-sm text-ink-muted">
        <Link href="/" className="font-semibold text-yellow-ink hover:text-ink">
          Back to the home page
        </Link>
      </p>
    </div>
  );
}
