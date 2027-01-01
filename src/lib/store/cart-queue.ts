// Quick taps on plus and minus, for a cart kept on the server.
//
// The number on screen follows the taps at once. The server hears only the latest number,
// one call at a time, so an old answer can never overwrite a newer one. The whole cart
// shares one queue, not just one line: the server saves the cart as a whole, and two calls
// at once could each undo the other.
import type { CartView } from './types';

/** Numbers the shopper has chosen that the server has not confirmed yet. 0 means removed. */
export type Wanted = ReadonlyMap<string, number>;
export const NOTHING_WANTED: Wanted = new Map();

export type CartQueueDeps = {
  setQty: (id: string, qty: number) => Promise<CartView>;
  getCart: () => Promise<CartView>;
  onCart: (cart: CartView) => void;
  onWanted: (wanted: Wanted) => void;
};

export function createCartQueue(deps: CartQueueDeps) {
  const wanted = new Map<string, number>();
  const sending = new Map<string, Promise<void>>();
  let last: Promise<unknown> = Promise.resolve();
  let showing = false;

  const showCart = (cart: CartView) => {
    if (showing) deps.onCart(cart);
  };
  const showWanted = () => {
    if (showing) deps.onWanted(new Map(wanted));
  };

  /** One queue per signed-in session: after `hide`, a late answer no longer reaches the screen. */
  function show(): void {
    showing = true;
    showWanted();
  }
  function hide(): void {
    showing = false;
  }

  function run<T>(job: () => Promise<T>): Promise<T> {
    const mine = last.then(job);
    last = mine.catch(() => undefined);
    return mine;
  }

  /** Makes a cart call after every one asked for before it, and shows the cart it answers with. */
  async function call(job: () => Promise<CartView>): Promise<CartView> {
    const cart = await run(job);
    showCart(cart);
    return cart;
  }

  /** Sends the number for one line until the server has the latest one. */
  async function send(id: string): Promise<void> {
    for (;;) {
      let sent: number | undefined;
      let failure: unknown = null;
      await run(async () => {
        sent = wanted.get(id);
        try {
          showCart(await deps.setQty(id, sent ?? 0));
        } catch (e) {
          failure = e;
          // A lost answer does not say whether the server acted, so look at the real cart.
          const real = await deps.getCart().catch(() => null);
          if (real) showCart(real);
        }
      });
      if (wanted.get(id) !== sent) continue; // tapped again meanwhile
      if (failure) throw failure;
      return;
    }
  }

  /** Resolves when the server has settled the line; rejects if it refused the last number. */
  function setQty(id: string, qty: number): Promise<void> {
    wanted.set(id, qty);
    showWanted();
    const running = sending.get(id);
    if (running) return running;
    const job = send(id).finally(() => {
      // From here the screen shows the server's own number, corrections included.
      wanted.delete(id);
      sending.delete(id);
      showWanted();
    });
    sending.set(id, job);
    return job;
  }

  return { show, hide, call, setQty };
}

/** The server's cart with the shopper's newest numbers on it. For show only: checkout asks the server. */
export function withWanted(cart: CartView, wanted: Wanted): CartView {
  if (!cart.items.some((i) => (wanted.get(i.store_product_id) ?? i.qty) !== i.qty)) return cart;
  const items = cart.items.flatMap((i) => {
    const qty = wanted.get(i.store_product_id) ?? i.qty;
    if (qty === i.qty) return [i];
    if (qty <= 0) return [];
    const member = i.member_line_total_paise;
    return [
      {
        ...i,
        qty,
        line_total_paise: i.unit_price_paise * qty,
        member_line_total_paise: member ? Math.round((member / i.qty) * qty) : member,
      },
    ];
  });
  return {
    ...cart,
    items,
    subtotal_paise: items.reduce((n, i) => n + i.line_total_paise, 0),
    member_savings_paise: items.reduce(
      (n, i) => n + (i.member_line_total_paise ? i.line_total_paise - i.member_line_total_paise : 0),
      0,
    ),
  };
}
