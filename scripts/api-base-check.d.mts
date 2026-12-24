export function isLocalAddress(value: string | undefined | null): boolean;
export function isLiveSite(env: Record<string, string | undefined>): boolean;
export function apiBaseProblems(env: Record<string, string | undefined>): string[];
export function assertApiBase(env: Record<string, string | undefined>): void;
