'use client';

// The browser end of visitor counting: adds the two companies' scripts and hands them
// events. All the rules (no consent, nothing happens) live in tracking.ts.

import {
  createTracker,
  purchaseStore,
  type Call,
  type Tracking,
  type TrackEvent,
} from './tracking.ts';

type Win = Window &
  typeof globalThis & {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & { queue?: unknown[]; callMethod?: (...a: unknown[]) => void };
    _fbq?: unknown;
  };

const win = () => window as Win;

function addScript(src: string) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function load(t: Tracking) {
  const w = win();
  if (t.ga_measurement_id) {
    const id = t.ga_measurement_id;
    w.dataLayer = w.dataLayer || [];
    // gtag must push the `arguments` object itself; a rest-args copy is ignored by the library.
    w.gtag = function gtag() {
      w.dataLayer!.push(arguments);
    };
    w.gtag('js', new Date());
    // Page views are sent by hand, with a cleaned address.
    w.gtag('config', id, { send_page_view: false, allow_ad_personalization_signals: false });
    addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`);
  }
  if (t.meta_pixel_id) {
    const stub = function (...args: unknown[]) {
      if (stub.callMethod) stub.callMethod(...args);
      else stub.queue.push(args);
    } as unknown as NonNullable<Win['fbq']> & { queue: unknown[] };
    stub.queue = [];
    w.fbq = stub;
    w._fbq = stub;
    w.fbq('init', t.meta_pixel_id);
    addScript('https://connect.facebook.net/en_US/fbevents.js');
  }
}

function send(c: Call) {
  const w = win();
  if (c.target === 'ga') w.gtag?.('event', c.event, c.params);
  else if (c.eventId) w.fbq?.('track', c.event, c.params, { eventID: c.eventId });
  else w.fbq?.('track', c.event, c.params);
}

function storage(kind: 'localStorage' | 'sessionStorage') {
  try {
    return window[kind];
  } catch {
    return null;
  }
}

const seen = purchaseStore({
  getItem: (k) => storage('localStorage')?.getItem(k) ?? null,
  setItem: (k, v) => storage('localStorage')?.setItem(k, v),
});

export const tracker = createTracker({
  load,
  send,
  where: () => ({
    href: window.location.href,
    search: window.location.search,
    referrer: document.referrer || undefined,
  }),
  purchaseSeen: seen.seen,
  markPurchase: seen.mark,
});

/** Safe to call anywhere: it does nothing unless the visitor accepted and an ID is set. */
export const track = (e: TrackEvent) => {
  if (typeof window !== 'undefined') tracker.track(e);
};
