// "Sign in, then come back to the same place." The return address travels in a URL,
// so it must never be allowed to send someone to another website.

/**
 * Returns `next` when it is a path on this site, otherwise `fallback`.
 * Rejects absolute URLs, protocol-relative `//host`, backslash tricks and control
 * characters. Query strings such as `?pay=1` are kept.
 */
export function safeNext(next: string | null | undefined, fallback = '/store/account/'): string {
  if (!next) return fallback;
  let value = next.trim();
  if (!value.startsWith('/')) return fallback;
  // Browsers treat "/\host" and "//host" as another site.
  if (value.startsWith('//') || value.startsWith('/\\')) return fallback;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback;
  // Never bounce back into the sign-in or sign-up pages.
  if (/^\/store\/(login|signup)\/?(\?|$)/.test(value)) return fallback;
  if (value.length > 2000) return fallback;
  value = value.replace(/#.*$/, '');
  return value || fallback;
}

/** The address to send a signed-out visitor to, remembering where they were. */
export function loginUrlFor(pathname: string, search = ''): string {
  const back = safeNext(`${pathname}${search ?? ''}`, '/store/account/');
  return `/store/login/?next=${encodeURIComponent(back)}`;
}
