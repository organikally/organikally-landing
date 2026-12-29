'use client';

// Visitor counting. With no ID set by staff this renders nothing and loads nothing. With an
// ID set, a small bar asks once; the scripts load only after Accept. The choice is kept in
// this browser and the footer's "Cookie choices" link opens the bar again.

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { tracker } from '@/lib/analytics';
import {
  hasTracking,
  readConsent,
  REOPEN_EVENT,
  saveConsent,
  type Consent,
  type Tracking,
} from '@/lib/tracking';

const store = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export default function Analytics({ tracking }: { tracking: Tracking }) {
  const on = hasTracking(tracking);
  const pathname = usePathname();
  const [consent, setConsent] = useState<Consent>(null);
  const [asking, setAsking] = useState(false);

  const idKey = `${tracking.ga_measurement_id ?? ''}|${tracking.meta_pixel_id ?? ''}`;

  // Tell the tracker what staff set and what this visitor chose before.
  useEffect(() => {
    tracker.configure(on ? tracking : null);
    if (!on) return;
    const saved = readConsent(store());
    setConsent(saved);
    setAsking(saved === null);
    tracker.setConsent(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, idKey]);

  // Every page, including moves inside the site.
  useEffect(() => {
    if (on) tracker.track({ name: 'page_view' });
  }, [on, pathname]);

  useEffect(() => {
    if (!on) return;
    const open = () => setAsking(true);
    window.addEventListener(REOPEN_EVENT, open);
    return () => window.removeEventListener(REOPEN_EVENT, open);
  }, [on]);

  if (!on || !asking) return null;

  const choose = (v: 'accepted' | 'declined') => {
    saveConsent(store(), v);
    setConsent(v);
    setAsking(false);
    tracker.setConsent(v);
  };

  return (
    <div
      role="region"
      aria-label="Cookie choices"
      className="fixed inset-x-3 bottom-3 z-[90] mx-auto max-w-2xl rounded-2xl border border-line bg-white p-4 shadow-lg md:inset-x-6 md:bottom-6 md:p-5"
    >
      <p className="text-note text-ink">
        We use cookies to count visits and measure adverts.{' '}
        <Link href="/policies/privacy/" className="font-semibold text-yellow-ink underline underline-offset-2 hover:text-ink">
          Privacy policy
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => choose('accepted')}
          className="inline-flex min-h-10 items-center justify-center rounded-full bg-yellow px-6 text-note font-semibold text-ink transition hover:bg-yellow-deep"
        >
          Accept
        </button>
        <button
          type="button"
          onClick={() => choose('declined')}
          className="inline-flex min-h-10 items-center justify-center rounded-full border border-ink/20 px-6 text-note font-semibold text-ink transition hover:bg-surface"
        >
          No thanks
        </button>
      </div>
      {consent && (
        <p className="mt-2 text-note text-ink-muted">
          Your choice now: {consent === 'accepted' ? 'accepted' : 'no thanks'}.
        </p>
      )}
    </div>
  );
}
