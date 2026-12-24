// Small checks for the account forms, matching the server's rules, so a mistake is caught
// before the button is pressed. Pure on purpose: no imports.

/** Same rule as the server (§8): at least 8 characters and at least 3 of lower, upper, digit, symbol. */
export function passwordOk(pw: string): boolean {
  if (pw.length < 8) return false;
  let classes = 0;
  if (/[a-z]/.test(pw)) classes++;
  if (/[A-Z]/.test(pw)) classes++;
  if (/[0-9]/.test(pw)) classes++;
  if (/[^a-zA-Z0-9]/.test(pw)) classes++;
  return classes >= 3;
}

export const PASSWORD_HELP = 'At least 8 characters, mixing upper and lower case, a number or a symbol.';

/**
 * The server accepts a blank phone (clears it) or 7 to 15 digits with only + - ( ) and spaces
 * besides. Returns a plain sentence when the value would be refused, else null.
 */
export function phoneProblem(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  const digits = value.replace(/\D/g, '');
  if (/[^0-9+\-() ]/.test(value) || digits.length < 7 || digits.length > 15) {
    return 'Enter a valid phone number, 7 to 15 digits.';
  }
  return null;
}

/** A plain check that an email looks like one (the server checks properly). */
export function looksLikeEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

/** The word a shopper types to confirm closing their account. */
export const CLOSE_WORD = 'CLOSE';

export function closeConfirmed(typed: string): boolean {
  return typed.trim().toUpperCase() === CLOSE_WORD;
}

/** A due date from the address of the "account closing" page: only a real date is shown. */
export function readDueDate(raw: string | null | undefined): Date | null {
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Closes a sentence from the server with a full stop when it has none, so more text can follow it. */
export function endSentence(text: string): string {
  const t = text.trim();
  return /[.!?]$/.test(t) ? t : `${t}.`;
}
