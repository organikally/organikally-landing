// Visitor counting (Google Analytics and the Meta pixel), kept apart from the screens so the
// rules can be tested without a browser:
//   • nothing loads and nothing is sent until the visitor has pressed Accept;
//   • no ID set by staff means no banner and no code at all;
//   • page addresses are stripped of everything but utm_* before they leave the site, so a
//     reset link, an email address or a search never reaches either company.

export type Tracking = { ga_measurement_id: string | null; meta_pixel_id: string | null };

export const NO_TRACKING: Tracking = { ga_measurement_id: null, meta_pixel_id: null };

const GA_ID = /^G-[A-Z0-9]{4,14}$/;
const META_ID = /^\d{5,20}$/;

/** The IDs staff typed, if they look right. Anything odd counts as "not set". */
export function readTracking(raw: unknown): Tracking {
  if (!raw || typeof raw !== 'object') return NO_TRACKING;
  const o = raw as Record<string, unknown>;
  const ga = typeof o.ga_measurement_id === 'string' ? o.ga_measurement_id.trim().toUpperCase() : '';
  const meta = typeof o.meta_pixel_id === 'string' ? o.meta_pixel_id.trim() : '';
  const t: Tracking = {
    ga_measurement_id: GA_ID.test(ga) ? ga : null,
    meta_pixel_id: META_ID.test(meta) ? meta : null,
  };
  return t.ga_measurement_id || t.meta_pixel_id ? t : NO_TRACKING;
}

export const hasTracking = (t: Tracking | null | undefined): t is Tracking =>
  !!t && (!!t.ga_measurement_id || !!t.meta_pixel_id);

// ── The visitor's choice ────────────────────────────────────────────────────

export type Consent = 'accepted' | 'declined' | null;
export const CONSENT_KEY = 'organikaly.cookie-choice';
/** The footer's "Cookie choices" link asks the bar to open again with this window event. */
export const REOPEN_EVENT = 'organikaly:cookie-choices';

type Store = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function readConsent(store: Pick<Store, 'getItem'> | null | undefined): Consent {
  try {
    const v = store?.getItem(CONSENT_KEY);
    return v === 'accepted' || v === 'declined' ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(store: Pick<Store, 'setItem'> | null | undefined, v: 'accepted' | 'declined') {
  try {
    store?.setItem(CONSENT_KEY, v);
  } catch {
    /* private mode: the choice then lasts until the tab closes */
  }
}

// ── Page addresses ──────────────────────────────────────────────────────────

const KEEP = /^utm_(source|medium|campaign|term|content|id)$/;

/** The address without its fragment and with only utm_* left in the query. */
export function cleanUrl(href: string): string {
  let u: URL;
  try {
    u = new URL(href, 'http://relative.invalid');
  } catch {
    return '';
  }
  const kept = new URLSearchParams();
  u.searchParams.forEach((v, k) => {
    if (KEEP.test(k)) kept.append(k, v.slice(0, 100));
  });
  const q = kept.toString();
  const base = u.hostname === 'relative.invalid' ? '' : u.origin;
  return `${base}${u.pathname}${q ? `?${q}` : ''}`;
}

/** True when the address has nothing in its query except utm_*. */
export function isPlainSearch(search: string): boolean {
  const p = new URLSearchParams(search);
  for (const k of p.keys()) if (!KEEP.test(k)) return false;
  return true;
}

// ── Events ──────────────────────────────────────────────────────────────────

export type TrackItem = { slug: string; name: string; price_paise: number; qty: number };

export type TrackEvent =
  | { name: 'page_view' }
  | { name: 'view_item'; items: TrackItem[] }
  | { name: 'add_to_cart'; items: TrackItem[] }
  | { name: 'begin_checkout'; items: TrackItem[]; value_paise: number }
  | {
      name: 'purchase';
      /** The order code. */
      transaction_id: string;
      value_paise: number;
      shipping_paise?: number;
      items: TrackItem[];
    };

export type Call =
  | { target: 'ga'; event: string; params: Record<string, unknown> }
  | { target: 'meta'; event: string; params: Record<string, unknown>; eventId?: string };

const rupees = (paise: number) => Math.round(paise) / 100;
const worth = (items: TrackItem[]) => items.reduce((n, i) => n + i.price_paise * i.qty, 0);

export type Where = {
  /** The page's address as the browser has it (it is cleaned here). */
  href: string;
  search: string;
  referrer?: string;
};

/**
 * What to tell each company about one event. Meta reads the address from the browser itself
 * and cannot be given a cleaned one, so it hears nothing from a page whose address carries
 * anything beyond utm_*.
 */
export function planCalls(event: TrackEvent, t: Tracking, where: Where): Call[] {
  const calls: Call[] = [];
  const location = cleanUrl(where.href);
  const metaOk = isPlainSearch(where.search);

  const gaItems = (items: TrackItem[]) =>
    items.map((i) => ({
      item_id: i.slug,
      item_name: i.name,
      price: rupees(i.price_paise),
      quantity: i.qty,
    }));
  const ids = (items: TrackItem[]) => items.map((i) => i.slug);
  const count = (items: TrackItem[]) => items.reduce((n, i) => n + i.qty, 0);

  if (t.ga_measurement_id) {
    // Google adds the address and referrer to every event by itself, so both are given
    // here, cleaned, on every event and not only on page views.
    const ref = where.referrer ? cleanUrl(where.referrer) : '';
    const base = { page_location: location, ...(ref ? { page_referrer: ref } : {}) };
    switch (event.name) {
      case 'page_view':
        calls.push({ target: 'ga', event: 'page_view', params: { ...base } });
        break;
      case 'view_item':
      case 'add_to_cart':
        calls.push({
          target: 'ga',
          event: event.name,
          params: { ...base, currency: 'INR', value: rupees(worth(event.items)), items: gaItems(event.items) },
        });
        break;
      case 'begin_checkout':
        calls.push({
          target: 'ga',
          event: 'begin_checkout',
          params: { ...base, currency: 'INR', value: rupees(event.value_paise), items: gaItems(event.items) },
        });
        break;
      case 'purchase':
        calls.push({
          target: 'ga',
          event: 'purchase',
          params: {
            ...base,
            transaction_id: event.transaction_id,
            currency: 'INR',
            value: rupees(event.value_paise),
            ...(event.shipping_paise != null ? { shipping: rupees(event.shipping_paise) } : {}),
            items: gaItems(event.items),
          },
        });
        break;
    }
  }

  if (t.meta_pixel_id && metaOk) {
    switch (event.name) {
      case 'page_view':
        calls.push({ target: 'meta', event: 'PageView', params: {} });
        break;
      case 'view_item':
      case 'add_to_cart':
        calls.push({
          target: 'meta',
          event: event.name === 'view_item' ? 'ViewContent' : 'AddToCart',
          params: {
            content_ids: ids(event.items),
            content_name: event.items[0]?.name,
            content_type: 'product',
            value: rupees(worth(event.items)),
            currency: 'INR',
          },
        });
        break;
      case 'begin_checkout':
        calls.push({
          target: 'meta',
          event: 'InitiateCheckout',
          params: {
            content_ids: ids(event.items),
            content_type: 'product',
            num_items: count(event.items),
            value: rupees(event.value_paise),
            currency: 'INR',
          },
        });
        break;
      case 'purchase':
        calls.push({
          target: 'meta',
          event: 'Purchase',
          params: {
            content_ids: ids(event.items),
            content_type: 'product',
            num_items: count(event.items),
            value: rupees(event.value_paise),
            currency: 'INR',
          },
          eventId: event.transaction_id,
        });
        break;
    }
  }
  return calls;
}

// ── The tracker ─────────────────────────────────────────────────────────────

export type TrackerIo = {
  /** Add the companies' scripts to the page. Called once, and only after Accept. */
  load: (t: Tracking) => void;
  send: (c: Call) => void;
  where: () => Where;
  /** Orders already counted in this browser, so a reload of the thank-you page counts nothing. */
  purchaseSeen: (code: string) => boolean;
  markPurchase: (code: string) => void;
};

const QUEUE_MAX = 20;

/**
 * Holds the one rule that matters: until the visitor has accepted, nothing is loaded and
 * nothing is sent. Events that happen before the choice is known wait in memory; Decline
 * (or no IDs set) throws them away.
 */
export function createTracker(io: TrackerIo) {
  let config: Tracking | null | undefined; // undefined = the page has not said yet
  let consent: Consent = null;
  let loaded = false;
  let queue: TrackEvent[] = [];

  const live = () => hasTracking(config) && consent === 'accepted';

  const deliver = (e: TrackEvent) => {
    if (!hasTracking(config)) return;
    if (e.name === 'purchase') {
      if (io.purchaseSeen(e.transaction_id)) return;
      io.markPurchase(e.transaction_id);
    }
    for (const c of planCalls(e, config, io.where())) io.send(c);
  };

  const settle = () => {
    if (config === undefined || consent === null) return;
    if (!live()) {
      queue = [];
      return;
    }
    if (!loaded && hasTracking(config)) {
      loaded = true;
      io.load(config);
    }
    const waiting = queue;
    queue = [];
    waiting.forEach(deliver);
  };

  return {
    configure(t: Tracking | null) {
      config = hasTracking(t) ? t : null;
      settle();
    },
    setConsent(c: Consent) {
      consent = c;
      settle();
    },
    track(e: TrackEvent) {
      if (config === null || consent === 'declined') return;
      if (config === undefined || consent === null) {
        if (queue.length < QUEUE_MAX) queue.push(e);
        return;
      }
      deliver(e);
    },
    /** For tests and the footer link. */
    status: () => ({ loaded, queued: queue.length, consent, configured: config }),
  };
}

// Orders already counted. Kept in the browser's own storage, newest last, at most 30.
export const PURCHASE_KEY = 'organikaly.purchases-counted';

export function purchaseStore(store: Store | null | undefined) {
  const read = (): string[] => {
    try {
      const v = JSON.parse(store?.getItem(PURCHASE_KEY) ?? '[]');
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  };
  return {
    seen: (code: string) => read().includes(code),
    mark: (code: string) => {
      try {
        store?.setItem(PURCHASE_KEY, JSON.stringify([...read().filter((c) => c !== code), code].slice(-30)));
      } catch {
        /* nothing to do: at worst a reload counts the order twice in this browser */
      }
    },
  };
}
