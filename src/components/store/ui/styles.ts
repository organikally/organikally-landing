// Class strings shared by the cart, checkout, sign-in, account, order, return and support
// screens, so they all look like one place.
export const FIELD =
  'min-h-12 w-full rounded-xl border border-ink/20 bg-white px-4 py-2.5 text-copy text-ink outline-none transition focus:border-forest';
export const LABEL = 'mb-2 block text-note font-semibold text-ink';
export const BTN_PRIMARY =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-yellow px-8 py-2.5 text-center text-copy font-semibold text-ink transition hover:bg-yellow-deep active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50';
/** The Club's button on a light ground, and on its maroon. */
export const BTN_CLUB =
  'inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-market-rajma px-8 py-2.5 text-center text-copy font-semibold text-paper transition hover:bg-[#54201b] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50';
export const BTN_CLUB_GOLD =
  'inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-market-haldi px-8 py-2.5 text-center text-copy font-semibold text-ink transition hover:bg-paper active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50';
export const BTN_SECONDARY =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-ink/20 px-5 py-1.5 text-center text-note font-semibold text-ink transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50';
export const BTN_DANGER =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-red-700 px-8 py-2.5 text-center text-copy font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50';
/** A white box: the main thing on the page. */
export const CARD = 'rounded-card bg-white p-6 md:p-8';
/** A cream box: what goes with it, such as totals. */
export const SIDE = 'rounded-card border border-line bg-surface p-6 lg:p-8';
/** Main column and side column, the same widths as the cart and checkout. */
export const SPLIT = 'grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8';
export const PAGE = 'mx-auto max-w-container px-5 pb-24 pt-8 md:px-10';
export const LINK = 'font-semibold text-yellow-ink underline underline-offset-2 hover:text-ink';
/** A choice made with a round button: the chosen one is outlined in green. */
export const choice = (on: boolean) =>
  `flex cursor-pointer gap-4 rounded-2xl border-2 p-4 transition ${
    on ? 'border-forest bg-market-pista/50' : 'border-line hover:border-ink/30'
  }`;
