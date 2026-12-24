// The numbers the shipping, refund and FAQ pages and the checkout summary quote. They come
// from GET /store/policy-values (the store settings), so a page never says something the
// checkout does not do. If that call fails, or the older server has no such call, the
// last known values below are used: they are the store's current settings.
//
// Pure on purpose: no imports, so it runs under node:test.

export type Area =
  | { mode: 'all' }
  | { mode: 'list'; pincodeCount: number }
  | { mode: 'prefix'; prefixes: string[] };

export type PolicyNumbers = {
  flatFeePaise: number;
  freeShippingThresholdPaise: number;
  returnWindowHours: number;
  privacyResponseDays: number;
  /** The terms version the server is on (null when it could not be read). */
  termsVersion: string | null;
  /** Where we deliver, in summary (never the pincode list). Null when it could not be read. */
  area: Area | null;
};

/** The last known settings. Only used when the live numbers cannot be read. */
export const FALLBACK_POLICY: PolicyNumbers = {
  flatFeePaise: 4900,
  freeShippingThresholdPaise: 99900,
  returnWindowHours: 48,
  privacyResponseDays: 30,
  termsVersion: null,
  area: null,
};

function readArea(v: unknown): Area | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (o.mode === 'all') return { mode: 'all' };
  if (o.mode === 'list') {
    const n = whole(o.pincode_count);
    return n == null ? null : { mode: 'list', pincodeCount: n };
  }
  if (o.mode === 'prefix' && Array.isArray(o.pincode_prefixes)) {
    const prefixes = o.pincode_prefixes.filter((x): x is string => typeof x === 'string' && /^\d{1,6}$/.test(x));
    return { mode: 'prefix', prefixes };
  }
  return null;
}

function whole(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.trunc(v) : null;
}

/** Reads a policy-values answer, keeping a fallback for anything missing or odd. */
export function readPolicy(raw: unknown, fallback: PolicyNumbers = FALLBACK_POLICY): PolicyNumbers {
  if (!raw || typeof raw !== 'object') return fallback;
  const o = raw as Record<string, unknown>;
  return {
    flatFeePaise: whole(o.flat_fee_paise) ?? fallback.flatFeePaise,
    freeShippingThresholdPaise: whole(o.free_shipping_threshold_paise) ?? fallback.freeShippingThresholdPaise,
    returnWindowHours: whole(o.return_window_hours) ?? fallback.returnWindowHours,
    privacyResponseDays: whole(o.privacy_response_days) ?? fallback.privacyResponseDays,
    termsVersion: typeof o.terms_version === 'string' && o.terms_version ? o.terms_version : fallback.termsVersion,
    area: readArea(o.serviceable_area) ?? fallback.area,
  };
}

/** Whole rupees when there are no paise ("₹999"), else two decimals ("₹49.50"). */
export function rupees(paise: number): string {
  const n = paise / 100;
  const text = Number.isInteger(n)
    ? n.toLocaleString('en-IN')
    : n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `₹${text}`;
}

/** "48 hours", "1 hour", "3 days" (a whole number of days reads better than 72 hours). */
export function windowText(hours: number): string {
  if (hours === 1) return '1 hour';
  if (hours >= 48 && hours % 24 === 0) return `${hours / 24} days`;
  return `${hours} hours`;
}

/** One sentence for the shipping page and the FAQ. */
export function shippingSentence(p: PolicyNumbers): string {
  if (p.flatFeePaise === 0) return 'Shipping is free on every order.';
  if (p.freeShippingThresholdPaise <= 0) return `Shipping is a flat ${rupees(p.flatFeePaise)} per order.`;
  return `Shipping is a flat ${rupees(p.flatFeePaise)} per order. Orders of ${rupees(p.freeShippingThresholdPaise)} or more ship free.`;
}

/** The refund rule shown next to the Pay button. */
export function refundSummary(p: PolicyNumbers): string {
  return `Food can be returned only if something is wrong with it (damaged, wrong item, past its date or spoiled). Ask within ${windowText(p.returnWindowHours)} of delivery.`;
}

/** A sentence about where we deliver, or null when there is nothing exact to say. */
export function areaSentence(area: Area | null): string | null {
  if (!area) return null;
  if (area.mode === 'prefix' && area.prefixes.length > 0) {
    return `We currently deliver to pincodes starting with ${area.prefixes.join(', ')}.`;
  }
  if (area.mode === 'list' && area.pincodeCount > 0) {
    return `We currently deliver to ${area.pincodeCount} pincodes, and the list is growing.`;
  }
  return null;
}
