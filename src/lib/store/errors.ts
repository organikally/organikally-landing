// Turns whatever the server (or the network) said into one plain sentence for the
// customer. Pure on purpose: no imports, so it can be unit-tested without a browser.

const REASON_PHRASES = new Set([
  'bad request',
  'unauthorized',
  'forbidden',
  'not found',
  'method not allowed',
  'conflict',
  'unprocessable entity',
  'unprocessable content',
  'too many requests',
  'internal server error',
  'bad gateway',
  'service unavailable',
  'gateway timeout',
  'request entity too large',
  'payload too large',
  'unsupported media type',
]);

// A session that has ended: the server's generic answers for a bad or missing token.
const SESSION_ENDED = /not authenticated|could not validate credentials|invalid token|token (has )?expired|signature has expired/i;

/** One plain sentence for an HTTP status that came with no usable message. */
export function statusMessage(status: number): string {
  switch (status) {
    case 0:
      return 'We could not reach the store. Please check your connection and try again.';
    case 400:
      return 'That request was not accepted. Please check it and try again.';
    case 401:
      return 'Your session has ended. Please sign in again.';
    case 403:
      return 'You do not have permission to do that.';
    case 404:
      return 'We could not find that.';
    case 408:
      return 'The request took too long. Please try again.';
    case 409:
      return 'This changed while you were looking at it. Please reload and try again.';
    case 413:
      return 'That is too large to send. Please shorten it, or choose a smaller file, and try again.';
    case 415:
      return 'That file type is not supported.';
    case 422:
      return 'Some details look wrong. Please check them and try again.';
    case 429:
      return 'Too many attempts. Please wait a minute and try again.';
    case 502:
    case 503:
    case 504:
      return 'We could not reach the service just now. Please try again in a moment.';
    default:
      return status >= 500
        ? 'Something went wrong on our side. Please try again in a moment.'
        : 'Something went wrong. Please try again.';
  }
}

// Names the customer sees on the form, where the server's field name would read oddly.
const FIELD_LABELS: Record<string, string> = {
  line1: 'Address line 1',
  line2: 'Address line 2',
  new_password: 'Password',
  coupon_code: 'Coupon code',
  order_code: 'Order',
};

function humanizeField(loc: unknown): string {
  if (!Array.isArray(loc)) return '';
  const last = [...loc].reverse().find((p) => typeof p === 'string' && p !== 'body' && p !== 'query');
  if (typeof last !== 'string') return '';
  if (FIELD_LABELS[last]) return FIELD_LABELS[last];
  const words = last.replace(/_/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : '';
}

/** "Name must be 100 characters or fewer" for a value the server found too long. */
function lengthMessage(item: { type?: unknown; ctx?: unknown }, field: string): string | null {
  const ctx = (item.ctx && typeof item.ctx === 'object' ? item.ctx : {}) as { max_length?: unknown };
  const max = typeof ctx.max_length === 'number' ? ctx.max_length : null;
  if (max === null) return null;
  if (item.type === 'string_too_long') return `${field || 'That text'} must be ${max} characters or fewer`;
  if (item.type === 'too_long') return `${field || 'That list'} can have at most ${max} entries`;
  return null;
}

function cleanValidationMessage(msg: string): string {
  return msg.replace(/^value error,\s*/i, '').trim();
}

function fromString(text: string, status: number): string | null {
  const t = text.trim();
  if (!t) return null;
  if (REASON_PHRASES.has(t.toLowerCase())) return null;
  // A bare code such as "order_not_found" or "ERR_LIMIT" is not a sentence.
  if (/^[A-Za-z0-9]+([_.:-][A-Za-z0-9]+)+$/.test(t) && !/\s/.test(t) && t === t.toLowerCase()) return null;
  if (/^[A-Z0-9_]+$/.test(t) && t.includes('_')) return null;
  if (status === 401 && SESSION_ENDED.test(t)) return statusMessage(401);
  return t.length > 300 ? `${t.slice(0, 297)}...` : t;
}

function fromDetail(detail: unknown, status: number, depth = 0): string | null {
  if (detail == null || depth > 3) return null;
  if (typeof detail === 'string') return fromString(detail, status);
  if (Array.isArray(detail)) {
    const parts: string[] = [];
    for (const item of detail) {
      if (typeof item === 'string') {
        const s = fromString(item, status);
        if (s) parts.push(s);
      } else if (item && typeof item === 'object') {
        const o = item as { msg?: unknown; loc?: unknown; message?: unknown; type?: unknown; ctx?: unknown };
        const field = humanizeField(o.loc);
        const tooLong = lengthMessage(o, field);
        if (tooLong) {
          parts.push(tooLong);
          if (parts.length >= 2) break;
          continue;
        }
        const raw = typeof o.msg === 'string' ? o.msg : typeof o.message === 'string' ? o.message : '';
        if (!raw) continue;
        const msg = cleanValidationMessage(raw);
        parts.push(field ? `${field}: ${msg}` : msg);
      }
      if (parts.length >= 2) break;
    }
    return parts.length ? parts.join('. ') : null;
  }
  if (typeof detail === 'object') {
    const o = detail as { message?: unknown; detail?: unknown; msg?: unknown; errors?: unknown };
    const lead =
      fromDetail(o.message, status, depth + 1) ??
      fromDetail(o.msg, status, depth + 1) ??
      fromDetail(o.detail, status, depth + 1);
    // {"message": "Some details are not valid", "errors": {"field": "why"}}
    if (o.errors && typeof o.errors === 'object' && !Array.isArray(o.errors)) {
      const first = Object.entries(o.errors as Record<string, unknown>).find(
        ([, v]) => typeof v === 'string' && v.trim(),
      );
      if (first) {
        const why = String(first[1]).trim();
        return lead ? `${lead}: ${why}` : why;
      }
    }
    return lead;
  }
  return null;
}

/** The sentence to show for an error response body and status. */
export function extractDetail(data: unknown, status: number): string {
  if (status === 429) return statusMessage(429);
  if (data && typeof data === 'object' && 'detail' in data) {
    const msg = fromDetail((data as { detail: unknown }).detail, status);
    if (msg) return msg;
  }
  return statusMessage(status);
}

/**
 * True when we cannot know whether the server acted: no answer at all (network or
 * timeout) or a server-side failure. Money-moving callers must then check the real
 * state instead of telling the customer it failed.
 */
export function isUncertainStatus(status: number): boolean {
  return status === 0 || status === 408 || status >= 500;
}

// ── What to offer next ────────────────────────────────────────────────────
// The server refuses some requests in words that point at a next step. These tell the
// screens when to offer the matching link. They read the sentence on purpose: the server
// sends no code for these refusals.

/** Checkout was refused because the customer already holds the most unpaid orders. */
export function isTooManyUnpaidMessage(message: string): boolean {
  return /unpaid orders/i.test(message);
}

/** Pay-again was refused because the order is too old or changed: only a new order will do. */
export function isNewOrderNeededMessage(message: string): boolean {
  return /place a new order/i.test(message);
}
