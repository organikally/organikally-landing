/**
 * Release control for the content library.
 *
 * Pages unlock PAGES_PER_DAY at a time, counted in India time from
 * LIBRARY_START_DATE. Only pages listed in the manifest exist, so a
 * deploy can never dump the whole library onto the site by accident.
 *
 * Set the date here, or with the LIBRARY_START_DATE environment variable
 * (YYYY-MM-DD). LIBRARY_PREVIEW=all shows every page for local review only.
 */
export const DEFAULT_START_DATE: string | null = '2026-12-25';
export const PAGES_PER_DAY = 25;

export const startDate = (): string | null =>
  process.env.LIBRARY_START_DATE || DEFAULT_START_DATE;

export const previewAll = (): boolean => process.env.LIBRARY_PREVIEW === 'all';
