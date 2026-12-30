import { usePathname } from 'next/navigation';

/** Our addresses end in a slash, and so does every link in `site.ts`. */
export const withSlash = (path: string): string => path.replace(/\/?$/, '/');

/**
 * The page's address, always with the last slash. Amplify hands a page its address without it
 * ("/recipes"), while the browser has it ("/recipes/"): compare links with this, not with
 * `usePathname`, or the server and the browser disagree about which page is open.
 */
export const usePath = (): string => withSlash(usePathname() ?? '/');
