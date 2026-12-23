// Turns the seller details from GET /store/legal into the lines the footer, contact and
// policy pages show. A detail the server has not filled in is null, and then the caller
// keeps today's placeholder: nothing here ever invents a value. Types only, so it is
// unit-tested.
import type { LegalDetails } from './store/types';

export const DEFAULT_SUPPORT_EMAIL = 'support@organikaly.com';

const clean = (v: string | null | undefined): string | null => {
  const t = (v ?? '').trim();
  return t ? t : null;
};

export function supportEmail(legal: LegalDetails | null): string {
  return clean(legal?.support_email) ?? DEFAULT_SUPPORT_EMAIL;
}

export function supportPhone(legal: LegalDetails | null): string | null {
  return clean(legal?.support_phone);
}

/** "FSSAI Lic. No. 12345678901234" when known, else the placeholder text. */
export function licenceLine(legal: LegalDetails | null, placeholder: string): string {
  const n = clean(legal?.fssai);
  return n ? `FSSAI Lic. No. ${n}` : placeholder;
}

/** The business the customer is buying from, or null when the name is not set. */
export function businessName(legal: LegalDetails | null): string | null {
  return clean(legal?.legal_name) ?? clean(legal?.trade_name);
}

/** The registered address on one line, or null when it is not set. */
export function addressLine(legal: LegalDetails | null): string | null {
  return clean(legal?.address?.formatted);
}

/** "Legal name, address" when both are known; the name alone when only that is. */
export function entityLine(legal: LegalDetails | null): string | null {
  const name = businessName(legal);
  if (!name) return null;
  const addr = addressLine(legal);
  return addr ? `${name}, ${addr}` : name;
}

export function gstin(legal: LegalDetails | null): string | null {
  return clean(legal?.gstin);
}

/** City for the "courts at ..." clause, only when a real address city is set. */
export function registeredCity(legal: LegalDetails | null): string | null {
  return clean(legal?.address?.city);
}

/** "Name, designation, email, phone" using only what is filled in; null when no name. */
export function grievanceLine(legal: LegalDetails | null): string | null {
  const g = legal?.grievance_officer;
  const name = clean(g?.name);
  if (!name) return null;
  const parts = [name, clean(g?.designation), clean(g?.email), clean(g?.phone)].filter(Boolean);
  return parts.join(', ');
}
