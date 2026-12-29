// The cart of a shopper who has not signed in. It lives in the browser, and every open tab
// shares it, so the browser's copy is the only true one: each change starts by reading it.
// A tab that worked from its own memory would wipe out what another tab had just added.
import { GUEST_CART_KEY } from './client.ts';
import { LIMITS } from './limits.ts';
import type { GuestCartLine } from './types';

export type AddInput = Omit<GuestCartLine, 'qty'>;

/** The most of one product a cart line can hold: stock, the per-order limit, the server's cap. */
export function mostAllowed(line: { sellable_qty: number; max_qty_per_order?: number | null }): number {
  return Math.max(0, Math.min(line.sellable_qty, line.max_qty_per_order ?? Infinity, LIMITS.qty));
}

const clamp = (qty: number, line: AddInput) => Math.max(0, Math.min(qty, mostAllowed(line)));
const filled = (lines: GuestCartLine[]) => lines.filter((l) => l.qty > 0);

export function withAdded(lines: GuestCartLine[], input: AddInput, qty: number): GuestCartLine[] {
  const existing = lines.find((l) => l.store_product_id === input.store_product_id);
  const line = { ...existing, ...input, qty: clamp((existing?.qty ?? 0) + qty, input) };
  return filled(existing ? lines.map((l) => (l === existing ? line : l)) : [...lines, line]);
}

export function withQty(lines: GuestCartLine[], id: string, qty: number): GuestCartLine[] {
  return filled(lines.map((l) => (l.store_product_id === id ? { ...l, qty: clamp(qty, l) } : l)));
}

export function without(lines: GuestCartLine[], id: string): GuestCartLine[] {
  return lines.filter((l) => l.store_product_id !== id);
}

/** What is left after `moved` went into the account's cart: anything added since then stays. */
export function withoutMoved(lines: GuestCartLine[], moved: GuestCartLine[]): GuestCartLine[] {
  const took = new Map(moved.map((l) => [l.store_product_id, l.qty]));
  return lines.filter((l) => l.qty > (took.get(l.store_product_id) ?? 0));
}

function parse(raw: string | null): GuestCartLine[] {
  const lines: unknown = raw ? JSON.parse(raw) : [];
  return Array.isArray(lines) ? lines.filter((l) => l && l.store_product_id && l.qty > 0) : [];
}

/** `storage` is a function because a browser may refuse even to hand it over. */
export function guestCart(storage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  // Set only when the browser would not save (full, or private mode): this tab then keeps
  // the cart itself, so the shopper can still fill it.
  let unsaved: GuestCartLine[] | null = null;

  const read = (): GuestCartLine[] => {
    if (unsaved) return unsaved;
    try {
      return parse(storage().getItem(GUEST_CART_KEY));
    } catch {
      return [];
    }
  };

  /** Reads what is saved now, applies `edit`, saves the result and returns it. */
  const change = (edit: (lines: GuestCartLine[]) => GuestCartLine[]): GuestCartLine[] => {
    const lines = edit(read());
    try {
      storage().setItem(GUEST_CART_KEY, JSON.stringify(lines));
      unsaved = null;
    } catch {
      unsaved = lines;
    }
    return lines;
  };

  return { read, change };
}
