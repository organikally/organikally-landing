// Rules for the return / replacement form and plain-words labels for returns and
// support tickets. Pure (types only), so it is unit-tested.
import type {
  ReturnKind,
  ReturnOptions,
  ReturnReason,
  ReturnStatus,
  TicketCategory,
  TicketStatus,
} from './types';
import { LIMITS } from './limits.ts';

/**
 * Support and return emails go only to an address the customer has verified; the same
 * replies always show on the site. `verified` is false only when the server said so.
 */
export function emailRepliesReach(customer: { email_verified?: boolean } | null | undefined): boolean {
  return customer?.email_verified !== false;
}

export const MAX_PHOTOS = 6;
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const MAX_NOTE = LIMITS.returnNote;
export const MAX_SUBJECT = LIMITS.ticketSubject;
export const MAX_TICKET_BODY = LIMITS.ticketBody;

export const REASON_LABELS: Record<ReturnReason, string> = {
  damaged: 'Arrived damaged',
  leaking: 'Leaking',
  wrong_item: 'Wrong item received',
  expired: 'Past its best-before date',
  defective: 'Quality problem or spoilage',
};

export const KIND_LABELS: Record<ReturnKind, string> = {
  return: 'Return and refund',
  replacement: 'Replacement',
};

export const RETURN_STATUS: Record<ReturnStatus, { label: string; tone: 'good' | 'wait' | 'bad' | 'neutral'; help: string }> = {
  requested: { label: 'Requested', tone: 'wait', help: 'We have your request and will review it shortly.' },
  approved: { label: 'Approved', tone: 'good', help: 'Approved. We will arrange the next step and keep you posted.' },
  rejected: { label: 'Not approved', tone: 'bad', help: 'We could not approve this request.' },
  received: { label: 'Received', tone: 'good', help: 'We have the items back and are finishing your refund or replacement.' },
  refunded: { label: 'Refunded', tone: 'good', help: 'Your refund has been issued.' },
  replaced: { label: 'Replaced', tone: 'good', help: 'A replacement order has been created for you.' },
  cancelled: { label: 'Withdrawn', tone: 'neutral', help: 'You withdrew this request.' },
};

export const TICKET_CATEGORIES: { value: TicketCategory; label: string }[] = [
  { value: 'order', label: 'My order' },
  { value: 'payment', label: 'Payment' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'product', label: 'A product' },
  { value: 'return_refund', label: 'Return or refund' },
  { value: 'account', label: 'My account' },
  { value: 'other', label: 'Something else' },
];

export const TICKET_STATUS: Record<TicketStatus, { label: string; tone: 'good' | 'wait' | 'bad' | 'neutral' }> = {
  open: { label: 'Open', tone: 'wait' },
  awaiting_customer: { label: 'Waiting for you', tone: 'wait' },
  resolved: { label: 'Resolved', tone: 'good' },
  closed: { label: 'Closed', tone: 'neutral' },
};

export const canWithdrawReturn = (status: ReturnStatus) => status === 'requested' || status === 'approved';

// ── Photos ────────────────────────────────────────────────────────────────
const PHOTO_EXT = /\.(jpe?g|png|webp|heic|heif)$/i;
const PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

/** Null when the file may be uploaded, else a sentence saying why not. */
export function checkPhotoFile(file: { name: string; type: string; size: number }): string | null {
  const typeOk = PHOTO_TYPES.has((file.type || '').toLowerCase()) || (!file.type && PHOTO_EXT.test(file.name));
  if (!typeOk) return `${shortName(file.name)} is not a photo we accept. Use a JPEG, PNG, WebP or HEIC image.`;
  if (file.size <= 0) return `${shortName(file.name)} is empty.`;
  return null;
}

/** Null when the (possibly shrunk) file fits the server limit. */
export function checkPhotoSize(file: { name: string; size: number }): string | null {
  if (file.size > MAX_PHOTO_BYTES) return `${shortName(file.name)} is larger than 8 MB. Choose a smaller photo.`;
  return null;
}

export function shortName(name: string, max = 28): string {
  if (name.length <= max) return name;
  const dot = name.lastIndexOf('.');
  const ext = dot > 0 && name.length - dot <= 6 ? name.slice(dot) : '';
  return `${name.slice(0, max - ext.length - 1)}…${ext}`;
}

// ── Form ──────────────────────────────────────────────────────────────────
export type ReturnDraft = {
  kind: ReturnKind;
  reason: ReturnReason | '';
  note: string;
  /** units chosen per sku_id */
  qty: Record<string, number>;
  photoKeys: string[];
  /** photos still uploading or failed */
  photosPending: number;
};

export type ReturnPayload = {
  kind: ReturnKind;
  reason: ReturnReason;
  note?: string;
  lines: { sku_id: string; qty: number }[];
  photo_keys: string[];
};

/** Clamp what the shopper typed to what can still be returned. */
export function clampQty(value: number, returnable: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(Math.trunc(value), Math.max(0, returnable)));
}

export function validateReturn(draft: ReturnDraft, options: ReturnOptions): string | null {
  if (!draft.reason) return 'Choose what went wrong.';
  const chosen = options.lines.filter((l) => (draft.qty[l.sku_id] ?? 0) > 0);
  if (chosen.length === 0) return 'Choose at least one item.';
  for (const l of chosen) {
    const q = draft.qty[l.sku_id] ?? 0;
    if (q > l.returnable_qty) return `${l.name}: only ${l.returnable_qty} can still be returned.`;
  }
  if (draft.note.length > MAX_NOTE) return `Your note is too long (up to ${MAX_NOTE} characters).`;
  if (draft.photosPending > 0) return 'Wait for your photos to finish uploading, or remove the ones that failed.';
  if (draft.photoKeys.length === 0) return 'Add at least one photo of the product and packaging.';
  if (draft.photoKeys.length > MAX_PHOTOS) return `Add at most ${MAX_PHOTOS} photos.`;
  return null;
}

/** The form's four screens, in order. */
export const RETURN_STEPS = ['Packs', 'Problem', 'Photos', 'Fix'] as const;

/** What still stops the shopper leaving this step; null when they may go on. */
export function stepProblem(step: number, draft: ReturnDraft, options: ReturnOptions): string | null {
  const full = validateReturn(draft, options);
  if (step >= RETURN_STEPS.length - 1) return full;
  if (step === 0) {
    const chosen = options.lines.some((l) => (draft.qty[l.sku_id] ?? 0) > 0);
    return chosen ? null : 'Tap the pack that has the problem.';
  }
  if (step === 1) {
    if (!draft.reason) return 'Choose what went wrong.';
    return draft.note.length > MAX_NOTE ? `Your note is too long (up to ${MAX_NOTE} characters).` : null;
  }
  if (draft.photosPending > 0) return 'Wait for your photos to finish uploading, or remove the ones that failed.';
  return draft.photoKeys.length === 0 ? 'Add at least one photo of the product and packaging.' : null;
}

export function buildReturnPayload(draft: ReturnDraft, options: ReturnOptions): ReturnPayload {
  const lines = options.lines
    .map((l) => ({ sku_id: l.sku_id, qty: clampQty(draft.qty[l.sku_id] ?? 0, l.returnable_qty) }))
    .filter((l) => l.qty > 0);
  const note = draft.note.trim();
  return {
    kind: draft.kind,
    reason: draft.reason as ReturnReason,
    ...(note ? { note } : {}),
    lines,
    photo_keys: [...draft.photoKeys],
  };
}
