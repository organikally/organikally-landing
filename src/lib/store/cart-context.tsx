'use client';

// Cart (STORE_CONTRACT §5.3, §5.3.2, §8). Two modes:
//  • Guest  → cart in localStorage (`organikaly.cart`), shared by every open tab
//             (guest-cart.ts). Display totals are computed locally for UX only (never sent
//             to the server as money).
//  • Authed → server cart is authoritative; all mutations hit /store/cart/**, one at a
//             time (cart-queue.ts). Quick taps show at once and only the last is sent.
// On login the guest cart MERGES (set-to-max, idempotent) into the server cart, then
// the localStorage cart is cleared.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { storeApi, errorMessage, GUEST_CART_KEY } from './client';
import { createCartQueue, NOTHING_WANTED, withWanted, type Wanted } from './cart-queue';
import { guestCart, withAdded, without, withoutMoved, withQty, type AddInput } from './guest-cart';
import { useAuth } from './auth-context';
import { track } from '../analytics';
import type { CartNotice, CartView, GuestCartLine } from './types';

export type CartLineDisplay = {
  store_product_id: string;
  slug: string;
  name: string;
  image: string;
  qty: number;
  unit_price_paise: number;
  line_total_paise: number;
  compare_at_price_paise?: number | null;
  member_line_total_paise?: number | null;
  members_only?: boolean;
  in_stock: boolean;
  low_stock: boolean;
  sellable_qty: number;
  max_qty_per_order?: number | null;
};

type CartContextValue = {
  /** True when the signed-in shopper is a Club member (the server's answer). */
  isMember: boolean;
  /** What the club takes off this cart, whether or not the shopper has joined. */
  memberSavingsPaise: number;
  items: CartLineDisplay[];
  itemCount: number;
  subtotalPaise: number;
  couponCode: string | null;
  couponDiscountPaise: number;
  /** The applied code takes the delivery charge off. */
  couponFreeDelivery: boolean;
  /** An automatic offer the server took off this cart (newer server); 0 when none. */
  offerName: string | null;
  offerDiscountPaise: number;
  notices: CartNotice[];
  ready: boolean;
  busy: boolean;
  error: string | null;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  /**
   * Resolves to null when the item went into the cart, or to the sentence to show the
   * shopper when the server refused it. Not put in `error`: the button that was pressed
   * shows it, and it would be out of place on the cart page.
   */
  add: (input: AddInput, qty?: number, opts?: { quiet?: boolean }) => Promise<string | null>;
  updateQty: (storeProductId: string, qty: number) => Promise<void>;
  remove: (storeProductId: string) => Promise<void>;
  /** Resolves to null when applied, or the reason it was refused. */
  applyCoupon: (code: string) => Promise<string | null>;
  removeCoupon: () => Promise<void>;
  refresh: () => Promise<void>;
  clearLocal: () => void;
};

export const CartContext = createContext<CartContextValue | null>(null);

function guestToDisplay(lines: GuestCartLine[]): CartLineDisplay[] {
  return lines.map((l) => ({
    store_product_id: l.store_product_id,
    slug: l.slug,
    name: l.name,
    image: l.image,
    qty: l.qty,
    unit_price_paise: l.unit_price_paise,
    line_total_paise: l.unit_price_paise * l.qty,
    member_line_total_paise: l.member_unit_price_paise ? l.member_unit_price_paise * l.qty : null,
    compare_at_price_paise: l.compare_at_price_paise ?? null,
    in_stock: l.sellable_qty > 0,
    low_stock: false,
    sellable_qty: l.sellable_qty,
    max_qty_per_order: l.max_qty_per_order ?? null,
  }));
}

function serverToDisplay(cart: CartView): CartLineDisplay[] {
  return cart.items.map((i) => ({
    store_product_id: i.store_product_id,
    slug: i.slug,
    name: i.name,
    image: i.image,
    qty: i.qty,
    unit_price_paise: i.unit_price_paise,
    line_total_paise: i.line_total_paise,
    compare_at_price_paise: null,
    member_line_total_paise: i.member_line_total_paise ?? null,
    members_only: i.members_only,
    in_stock: i.in_stock,
    low_stock: i.low_stock,
    sellable_qty: i.sellable_qty,
    max_qty_per_order: i.max_qty_per_order ?? null,
  }));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { token, ready: authReady } = useAuth();
  const [guest, setGuest] = useState<GuestCartLine[]>([]);
  const [mine] = useState(() => guestCart(() => window.localStorage));
  const [saved, setServer] = useState<CartView | null>(null);
  const [wanted, setWanted] = useState<Wanted>(NOTHING_WANTED);
  const [ready, setReady] = useState(false);
  const [jobs, setJobs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setOpen] = useState(false);
  // True once a signed-in shopper's saved cart has been asked for, so no page calls the cart
  // empty before the answer is in.
  const [synced, setSynced] = useState(false);
  const mergedFor = useRef<string | null>(null);

  // A new queue for each session (`token` is why it is made again).
  const queue = useMemo(
    () =>
      createCartQueue({
        setQty: (id, qty) =>
          qty > 0 ? storeApi.updateCartItem(id, qty) : storeApi.removeCartItem(id),
        getCart: storeApi.getCart,
        onCart: setServer,
        onWanted: setWanted,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [token],
  );
  const server = useMemo(() => saved && withWanted(saved, wanted), [saved, wanted]);
  const busy = jobs > 0 || wanted.size > 0;

  /** One cart call, with the buttons waiting for it. */
  const send = useCallback(
    async (job: () => Promise<CartView>) => {
      setJobs((n) => n + 1);
      try {
        await queue.call(job);
      } finally {
        setJobs((n) => n - 1);
      }
    },
    [queue],
  );

  // The guest cart, now and whenever another tab changes it (`key` is null for "all cleared").
  useEffect(() => {
    const show = () => setGuest(mine.read());
    const onStorage = (e: StorageEvent) => {
      if (e.key === GUEST_CART_KEY || e.key === null) show();
    };
    show();
    setReady(true);
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [mine]);

  // Drive server cart load + guest→server merge from the auth token.
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    queue.show();

    async function syncAuthed(t: string) {
      try {
        const guestLines = mine.read();
        // Merge is set-to-max + idempotent (§5.3.2); safe to run once per session.
        if (guestLines.length && mergedFor.current !== t) {
          mergedFor.current = t;
          await storeApi.mergeCart(
            guestLines.map((l) => ({ store_product_id: l.store_product_id, qty: l.qty })),
          );
          const left = mine.change((lines) => withoutMoved(lines, guestLines));
          if (!cancelled) setGuest(left);
        }
        await queue.call(storeApi.getCart);
      } catch {
        // Leave the guest cart intact on failure so nothing is lost.
        if (!cancelled) setServer(null);
      } finally {
        if (!cancelled) setSynced(true);
      }
    }

    if (token) {
      void syncAuthed(token);
    } else {
      mergedFor.current = null;
      setSynced(false);
      setServer(null);
      setGuest(mine.read());
    }

    return () => {
      cancelled = true;
      queue.hide();
    };
  }, [token, authReady, mine, queue]);

  const openCart = useCallback(() => setOpen(true), []);
  const closeCart = useCallback(() => setOpen(false), []);

  const refresh = useCallback(async () => {
    if (token) {
      try {
        await queue.call(storeApi.getCart);
      } catch {
        /* keep last view */
      }
    } else {
      setGuest(mine.read());
    }
  }, [token, queue, mine]);

  const add = useCallback(
    async (input: AddInput, qty = 1, opts?: { quiet?: boolean }): Promise<string | null> => {
      setError(null);
      if (token) {
        try {
          await send(() => storeApi.addCartItem(input.store_product_id, qty));
        } catch (e) {
          return errorMessage(e, 'Could not add to cart.');
        }
      } else {
        setGuest(mine.change((lines) => withAdded(lines, input, qty)));
      }
      track({
        name: 'add_to_cart',
        items: [{ slug: input.slug, name: input.name, price_paise: input.unit_price_paise, qty }],
      });
      if (!opts?.quiet) setOpen(true);
      return null;
    },
    [token, send, mine],
  );

  const updateQty = useCallback(
    async (storeProductId: string, qty: number) => {
      setError(null);
      if (!token) {
        setGuest(mine.change((lines) => withQty(lines, storeProductId, qty)));
        return;
      }
      try {
        await queue.setQty(storeProductId, qty);
      } catch (e) {
        setError(errorMessage(e, 'Could not update cart.'));
      }
    },
    [token, queue, mine],
  );

  const remove = useCallback(
    async (storeProductId: string) => {
      setError(null);
      if (!token) {
        setGuest(mine.change((lines) => without(lines, storeProductId)));
        return;
      }
      try {
        await queue.setQty(storeProductId, 0);
      } catch (e) {
        setError(errorMessage(e, 'Could not remove item.'));
      }
    },
    [token, queue, mine],
  );

  const applyCoupon = useCallback(
    async (code: string) => {
      if (!token) return 'Please sign in to apply a coupon.';
      try {
        await send(() => storeApi.applyCoupon(code.trim().toUpperCase()));
        return null;
      } catch (e) {
        return errorMessage(e, 'Coupon could not be applied.');
      }
    },
    [token, send],
  );

  const removeCoupon = useCallback(async () => {
    if (!token) return;
    await send(storeApi.removeCoupon).catch(() => undefined);
  }, [token, send]);

  const clearLocal = useCallback(() => {
    setGuest(mine.change(() => []));
    setServer(null);
  }, [mine]);

  const items = useMemo<CartLineDisplay[]>(
    () => (token && server ? serverToDisplay(server) : guestToDisplay(guest)),
    [token, server, guest],
  );

  const itemCount = useMemo(() => items.reduce((n, l) => n + l.qty, 0), [items]);

  const subtotalPaise = useMemo(
    () =>
      token && server
        ? server.subtotal_paise
        : items.reduce((n, l) => n + l.line_total_paise, 0),
    [token, server, items],
  );

  const isMember = !!(token && server?.is_member);
  const memberSavingsPaise =
    token && server
      ? (server.member_savings_paise ?? 0)
      : items.reduce(
          (n, l) => n + (l.member_line_total_paise ? l.line_total_paise - l.member_line_total_paise : 0),
          0,
        );

  const value = useMemo<CartContextValue>(
    () => ({
      isMember,
      memberSavingsPaise,
      items,
      itemCount,
      subtotalPaise,
      couponCode: token && server ? (server.coupon_code ?? null) : null,
      couponDiscountPaise: token && server ? server.coupon_discount_paise : 0,
      couponFreeDelivery: Boolean(token && server?.coupon_free_delivery),
      offerName: token && server ? (server.offer_name ?? null) : null,
      offerDiscountPaise: token && server ? (server.offer_discount_paise ?? 0) : 0,
      notices: token && server ? (server.notices ?? []) : [],
      ready: ready && authReady && (!token || synced),
      busy,
      error,
      isOpen,
      openCart,
      closeCart,
      add,
      updateQty,
      remove,
      applyCoupon,
      removeCoupon,
      refresh,
      clearLocal,
    }),
    [
      isMember,
      memberSavingsPaise,
      items,
      itemCount,
      subtotalPaise,
      token,
      server,
      synced,
      ready,
      authReady,
      busy,
      error,
      isOpen,
      openCart,
      closeCart,
      add,
      updateQty,
      remove,
      applyCoupon,
      removeCoupon,
      refresh,
      clearLocal,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}

/** Safe anywhere: pages outside the store have no cart and no member. */
export function useIsMember(): boolean {
  return useContext(CartContext)?.isMember ?? false;
}
