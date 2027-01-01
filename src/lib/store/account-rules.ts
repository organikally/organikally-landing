// Small checks for the account forms, matching the server's rules, so a mistake is caught
// before the button is pressed. Pure on purpose: no imports.

/** The two halves of the rule, for showing which one is still missing. */
export function passwordParts(pw: string): { long: boolean; mixed: boolean } {
  let classes = 0;
  if (/[a-z]/.test(pw)) classes++;
  if (/[A-Z]/.test(pw)) classes++;
  if (/[0-9]/.test(pw)) classes++;
  if (/[^a-zA-Z0-9]/.test(pw)) classes++;
  return { long: pw.length >= 8, mixed: classes >= 3 };
}

/** Same rule as the server (§8): at least 8 characters and at least 3 of lower, upper, digit, symbol. */
export function passwordOk(pw: string): boolean {
  const { long, mixed } = passwordParts(pw);
  return long && mixed;
}

export const PASSWORD_HELP =
  'At least 8 characters, mixing upper and lower case, a number or a symbol.';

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

const RIGHT_DOMAINS: [string, RegExp][] = [
  [
    'gmail.com',
    /^(gmail|gmial|gmal|gmai|gamil|gnail|gmaill|gmali|gmall|gmil|gemail)\.(com?|con|cm|om|in)$/,
  ],
  ['yahoo.com', /^(yahoo|yaho|yahooo|yhoo|yaoo|yahho)\.(com?|con|cm|om)$/],
  ['hotmail.com', /^(hotmail|hotmial|hotmal|hotmai|hotmil)\.(com?|con|cm|om)$/],
  ['outlook.com', /^(outlook|outlok|outloo|outllok)\.(com?|con|cm|om)$/],
  ['rediffmail.com', /^(rediffmail|redifmail|rediffmial)\.(com?|con|cm|om)$/],
];

/** "asha@gmial.com" → "asha@gmail.com" when the address looks mistyped, else null. */
export function emailSuggestion(v: string): string | null {
  const [name, domain, extra] = v.trim().split('@');
  if (!name || !domain || extra !== undefined) return null;
  const typed = domain.toLowerCase();
  const near = RIGHT_DOMAINS.find(([, slips]) => slips.test(typed));
  const right = near ? near[0] : typed.replace(/\.(con|vom|cmo|ocm)$/, '.com');
  return right === typed ? null : `${name}@${right}`;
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
