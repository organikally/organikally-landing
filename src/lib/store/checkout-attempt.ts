// One checkout attempt = one Idempotency-Key. The key stays the same while the cart,
// coupon and delivery address stay the same, so a second click, a lost reply or a page
// reload gives back the order that already exists instead of creating a second one.
// When any of those change, it is a different purchase and gets a new key.
//
// Pure on purpose: storage and key generation are passed in, so it runs under node:test.

export type KeyValueStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export const ATTEMPT_STORAGE_KEY = 'organikaly.checkout-attempt';

// The server holds an unpaid order for 30 minutes by default. A key older than this
// would only come back with "no longer active", so start fresh instead.
export const ATTEMPT_MAX_AGE_MS = 25 * 60 * 1000;

export type FingerprintInput = {
  items: { id: string; qty: number }[];
  coupon?: string | null;
  /** Coins the shopper asked to use. The server counts them as part of the request. */
  coins?: number;
  /** The buyer's note, when there is one. */
  note?: string | null;
  address: {
    name?: string | null;
    phone?: string | null;
    line1?: string | null;
    line2?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
  };
};

// The server compares the address text exactly (it only upper-cases the coupon), so the
// fingerprint does too: treating "delhi" and "Delhi" as one purchase would reuse a key
// the server then refuses as "a different request".
const norm = (v: string | null | undefined) => (v ?? '').trim();

/**
 * Same shape the server hashes: the lines, the coupon, the coins and WHERE it ships (not the
 * address id, which differs between a saved and a typed-in copy of one address).
 */
export function checkoutFingerprint(input: FingerprintInput): string {
  const items = [...input.items]
    .map((i) => `${i.id}x${Math.trunc(i.qty)}`)
    .sort()
    .join(',');
  const a = input.address;
  return JSON.stringify({
    items,
    coupon: norm(input.coupon).toUpperCase(),
    coins: Math.max(0, Math.trunc(input.coins ?? 0)),
    address: [a.name, a.phone, a.line1, a.line2, a.city, a.state, a.pincode].map(norm),
    // Left out when empty, so a purchase with no note keeps the key it always had.
    ...(norm(input.note) ? { note: norm(input.note) } : {}),
  });
}

type Stored = { fp: string; key: string; at: number };

function read(storage: KeyValueStorage): Stored | null {
  try {
    const raw = storage.getItem(ATTEMPT_STORAGE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<Stored>;
    if (typeof v.fp === 'string' && typeof v.key === 'string' && typeof v.at === 'number') {
      return { fp: v.fp, key: v.key, at: v.at };
    }
  } catch {
    /* damaged entry: treat as none */
  }
  return null;
}

/** The key to use for this purchase: the stored one when nothing changed, else a new one. */
export function attemptKey(
  storage: KeyValueStorage | null,
  fingerprint: string,
  makeKey: () => string,
  now: number = Date.now(),
): string {
  if (storage) {
    const cur = read(storage);
    if (cur && cur.fp === fingerprint && now - cur.at < ATTEMPT_MAX_AGE_MS && now >= cur.at) {
      return cur.key;
    }
  }
  const key = makeKey();
  try {
    storage?.setItem(ATTEMPT_STORAGE_KEY, JSON.stringify({ fp: fingerprint, key, at: now }));
  } catch {
    /* private mode or full: the key still works for this click */
  }
  return key;
}

/** Forget the key (order paid, or the server said the attempt is over). */
export function forgetAttempt(storage: KeyValueStorage | null): void {
  try {
    storage?.removeItem(ATTEMPT_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/** The two answers that mean "this key cannot be reused: start again with a new one". */
export function isStaleKeyMessage(message: string): boolean {
  return /no longer active|reused with a different request/i.test(message);
}
