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
import { storeApi, errorMessage, ApiError, GUEST_CART_KEY } from './client';
import { createCartQueue, NOTHING_WANTED, withWanted, type Wanted } from './cart-queue';
import {
  guestCart,
  toAddInput,
  withAdded,
  withFresh,
  without,
  withoutMoved,
  withQty,
  type AddInput,
} from './guest-cart';
import { useAuth } from './auth-context';
import { track } from '../analytics';
import { useLiveRefresh } from './use-live-refresh';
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
  /** Signed in, but the saved cart could not be loaded: do not call it empty. */
  unavailable: boolean;
  busy: boolean;
  error: string | null;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  /** This product's line, when it is in the cart. */
  line: (storeProductId: string) => CartLineDisplay | undefined;
  /** True while this product is on its way into the cart. */
  isAdding: (storeProductId: string) => boolean;
  /**
   * Resolves to null when the item went into the cart, or to the sentence to show the
   * shopper when it did not. Not put in `error`: the button that was pressed shows it, and
   * it would be out of place on the cart page.
   */
  add: (input: AddInput, qty?: number, opts?: { quiet?: boolean }) => Promise<string | null>;
  /**
   * Brings the cart up to at least these numbers (so a second press adds nothing), then opens
   * it. Resolves to the ones that could not go in.
   */
  addMany: (
    wanted: { input: AddInput; qty: number }[],
  ) => Promise<{ input: AddInput; message: string }[]>;
  /** 0 removes. Resolves to null, or to why the number could not be changed (also in `error`). */
  updateQty: (storeProductId: string, qty: number) => Promise<string | null>;
  remove: (storeProductId: string) => Promise<string | null>;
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

const qtyOf = (lines: { store_product_id: string; qty: number }[], id: string) =>
  lines.find((l) => l.store_product_id === id)?.qty ?? 0;

const trackAdded = (line: AddInput | CartLineDisplay, qty: number) =>
  track({
    name: 'add_to_cart',
    items: [{ slug: line.slug, name: line.name, price_paise: line.unit_price_paise, qty }],
  });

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
  /** Things this tab has to tell about the cart that the next server answer will not repeat. */
  const [told, setTold] = useState<CartNotice[]>([]);
  const [adding, setAdding] = useState<ReadonlySet<string>>(new Set());
  const addingNow = useRef(new Set<string>());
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

  const items = useMemo<CartLineDisplay[]>(
    () => (token && server ? serverToDisplay(server) : guestToDisplay(guest)),
    [token, server, guest],
  );
  const byId = useMemo(() => new Map(items.map((l) => [l.store_product_id, l])), [items]);
  const itemsNow = useRef(items);
  useEffect(() => {
    itemsNow.current = items;
  }, [items]);

  /** What the cart holds of a product right now (a guest's saved copy can be ahead of the screen). */
  const held = useCallback(
    (id: string) => qtyOf(token ? itemsNow.current : mine.read(), id),
    [token, mine],
  );

  /** One cart call, with the buttons waiting for it. */
  const send = useCallback(
    async (job: () => Promise<CartView>) => {
      setJobs((n) => n + 1);
      try {
        return await queue.call(job);
      } finally {
        setJobs((n) => n - 1);
      }
    },
    [queue],
  );

  /**
   * Shows the account's cart. Items picked before signing in move into it first; if that
   * fails they stay in the browser and the next call tries again. Never rejects.
   */
  const syncAccount = useCallback(async () => {
    if (!token) return;
    try {
      await queue.call(async () => {
        const moving = mine.read();
        if (!moving.length || mergedFor.current === token) return storeApi.getCart();
        try {
          // Set-to-max and idempotent (§5.3.2), so trying again is safe.
          const cart = await storeApi.mergeCart(
            moving.map((l) => ({ store_product_id: l.store_product_id, qty: l.qty })),
          );
          mergedFor.current = token;
          setGuest(mine.change((lines) => withoutMoved(lines, moving)));
          const names = new Map(moving.map((l) => [l.store_product_id, l.name]));
          setTold(
            (cart.notices ?? []).map((n) => {
              const name = n.store_product_id && names.get(n.store_product_id);
              return name ? { ...n, message: `${name}: ${n.message}` } : n;
            }),
          );
          return cart;
        } catch {
          setError('We could not move the items you picked into your account yet.');
          return storeApi.getCart();
        }
      });
    } catch {
      /* the last view stays; `unavailable` covers having none */
    }
  }, [token, queue, mine]);

  /** A guest's lines were saved in the browser, maybe days ago: ask the shop about them again. */
  const recheckGuest = useCallback(async () => {
    const lines = mine.read();
    setGuest(lines);
    const answers = await Promise.all(
      lines.map((l) =>
        storeApi.product(l.slug).then(
          (p) => (p.id === l.store_product_id ? toAddInput(p) : null),
          (e) => (e instanceof ApiError && e.status === 404 ? null : undefined),
        ),
      ),
    );
    const fresh = new Map<string, AddInput | null>();
    const gone: CartNotice[] = [];
    lines.forEach((l, i) => {
      const now = answers[i];
      if (now === undefined) return;
      fresh.set(l.store_product_id, now);
      if (now === null) {
        gone.push({
          code: 'item_unavailable',
          message: `${l.name} is no longer sold, so we took it out.`,
          store_product_id: l.store_product_id,
        });
      }
    });
    if (!fresh.size) return;
    setGuest(mine.change((now) => withFresh(now, fresh)));
    if (gone.length) setTold(gone);
  }, [mine]);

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

  // Load the account's cart, or go back to the browser's, whenever the session changes.
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    queue.show();
    // Nothing of an earlier session stays on screen.
    setServer(null);
    setSynced(false);
    setTold([]);
    setError(null);

    if (token) {
      void syncAccount().finally(() => {
        if (!cancelled) setSynced(true);
      });
    } else {
      mergedFor.current = null;
      setGuest(mine.read());
    }

    return () => {
      cancelled = true;
      queue.hide();
    };
  }, [token, authReady, mine, queue, syncAccount]);

  // Coming back to the tab: another tab, the phone app or the shop may have changed the cart.
  useLiveRefresh(() => (token ? syncAccount() : setGuest(mine.read())), null);

  const refresh = useCallback(
    () => (token ? syncAccount() : recheckGuest()),
    [token, syncAccount, recheckGuest],
  );

  const openCart = useCallback(() => {
    setError(null);
    setOpen(true);
    void refresh();
  }, [refresh]);
  const closeCart = useCallback(() => {
    setOpen(false);
    setError(null);
    setTold([]);
  }, []);

  const line = useCallback((id: string) => byId.get(id), [byId]);
  const isAdding = useCallback((id: string) => adding.has(id), [adding]);

  const add = useCallback(
    async (input: AddInput, qty = 1, opts?: { quiet?: boolean }): Promise<string | null> => {
      const id = input.store_product_id;
      if (addingNow.current.has(id)) return null; // a double tap adds once
      addingNow.current.add(id);
      setAdding(new Set(addingNow.current));
      setError(null);
      const before = held(id);
      try {
        let after: number;
        if (token) {
          after = qtyOf((await send(() => storeApi.addCartItem(id, qty))).items, id);
        } else {
          const lines = mine.change((now) => withAdded(now, input, qty));
          setGuest(lines);
          after = qtyOf(lines, id);
        }
        // The server answers with the cart even when stock or a limit let nothing more in.
        if (after <= before) {
          return before > 0
            ? 'Your cart already has all you can order of this.'
            : 'This pack is sold out.';
        }
        trackAdded(input, after - before);
        if (!opts?.quiet) setOpen(true);
        return null;
      } catch (e) {
        // A lost answer does not say whether the item went in, so look at the real cart.
        void syncAccount();
        return errorMessage(e, 'Could not add to cart.');
      } finally {
        addingNow.current.delete(id);
        setAdding(new Set(addingNow.current));
      }
    },
    [token, send, mine, held, syncAccount],
  );

  const addMany = useCallback<CartContextValue['addMany']>(
    async (list) => {
      const missed: { input: AddInput; message: string }[] = [];
      // One after the other: every answer is the whole cart, so they must not overtake each other.
      for (const { input, qty } of list) {
        const short = qty - held(input.store_product_id);
        if (short <= 0) continue;
        const message = await add(input, short, { quiet: true });
        if (message) missed.push({ input, message });
      }
      if (missed.length < list.length) setOpen(true);
      return missed;
    },
    [add, held],
  );

  const updateQty = useCallback(
    async (storeProductId: string, qty: number): Promise<string | null> => {
      setError(null);
      const was = itemsNow.current.find((l) => l.store_product_id === storeProductId);
      try {
        if (token) await queue.setQty(storeProductId, qty);
        else setGuest(mine.change((lines) => withQty(lines, storeProductId, qty)));
      } catch (e) {
        const message = errorMessage(e, 'Could not update cart.');
        setError(message);
        return message;
      }
      if (was && qty > was.qty) trackAdded(was, qty - was.qty);
      return null;
    },
    [token, queue, mine],
  );

  const remove = useCallback(
    async (storeProductId: string): Promise<string | null> => {
      setError(null);
      try {
        if (token) await queue.setQty(storeProductId, 0);
        else setGuest(mine.change((lines) => without(lines, storeProductId)));
        return null;
      } catch (e) {
        const message = errorMessage(e, 'Could not remove item.');
        setError(message);
        return message;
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
    setTold([]);
  }, [mine]);

  const itemCount = useMemo(() => items.reduce((n, l) => n + l.qty, 0), [items]);

  const subtotalPaise = useMemo(
    () =>
      token && server
        ? server.subtotal_paise
        : items.reduce((n, l) => n + l.line_total_paise, 0),
    [token, server, items],
  );

  const notices = useMemo(() => {
    const all = [...told, ...((token && server?.notices) || [])];
    const key = (n: CartNotice) => `${n.code}:${n.store_product_id}`;
    // The first of a kind wins: what this tab was told names the product.
    return all.filter((n, i) => all.findIndex((m) => key(m) === key(n)) === i);
  }, [told, token, server]);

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
      notices,
      ready: ready && authReady && (!token || synced),
      unavailable: Boolean(token) && synced && !saved,
      busy,
      error,
      isOpen,
      openCart,
      closeCart,
      line,
      isAdding,
      add,
      addMany,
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
      notices,
      token,
      server,
      saved,
      synced,
      ready,
      authReady,
      busy,
      error,
      isOpen,
      openCart,
      closeCart,
      line,
      isAdding,
      add,
      addMany,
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
