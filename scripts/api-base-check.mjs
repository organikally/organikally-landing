// The storefront reads the server's address from API_BASE (server side) and
// NEXT_PUBLIC_API_BASE (the browser). When either is missing the code falls back to
// http://localhost:8000, which on the live site means every page would quietly show an
// empty shop. This check names the problem instead.
//
// It runs in two places: next.config.mjs (a production build of the live site stops with the
// message) and src/lib/store/api.ts (a running production server refuses to use a local
// address). Plain JavaScript so next.config.mjs can import it.

/** True for an address that only works on the developer's own machine. */
export function isLocalAddress(value) {
  if (!value) return false;
  let host;
  try {
    host = new URL(value).hostname.toLowerCase();
  } catch {
    return false;
  }
  host = host.replace(/^\[|\]$/g, '');
  return (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    /^127\.\d+\.\d+\.\d+$/.test(host)
  );
}

/** True when this is the live site: SITE_ENV (set on Amplify production) or Vercel's production environment. */
export function isLiveSite(env) {
  return env.SITE_ENV === 'production' || env.VERCEL_ENV === 'production';
}

/**
 * Returns a list of plain sentences, one per problem. Empty when the addresses are fine
 * or when this is not the live site (local development keeps its localhost default).
 */
export function apiBaseProblems(env) {
  if (!isLiveSite(env)) return [];
  const problems = [];
  const server = (env.API_BASE ?? '').trim();
  const pub = (env.NEXT_PUBLIC_API_BASE ?? '').trim();
  if (!pub) {
    problems.push(
      'NEXT_PUBLIC_API_BASE is not set. The browser would call http://localhost:8000, so cart, sign-in and checkout would not work.',
    );
  } else if (isLocalAddress(pub)) {
    problems.push(`NEXT_PUBLIC_API_BASE points at a local address (${pub}).`);
  }
  if (!server && !pub) {
    problems.push('API_BASE is not set, so the shop pages would have no server to read products from.');
  } else if (server && isLocalAddress(server)) {
    problems.push(`API_BASE points at a local address (${server}).`);
  }
  return problems;
}

/** Throws one error listing every problem. Used by the build. */
export function assertApiBase(env) {
  const problems = apiBaseProblems(env);
  if (problems.length === 0) return;
  throw new Error(
    `Refusing to build the live site: ${problems.join(' ')} Set both in the hosting settings (production), for example https://api.organikaly.com/api/v1.`,
  );
}
