// The cart as shoppers use it: two tabs of one browser, and quick taps on plus and minus.
// Runs the real provider and the real quantity buttons (see support/screen.ts).
import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { asked, doing, later, Refusal, saved, server, settle, show, win, type Asked } from './support/screen.ts';
import type { CartView } from '../src/lib/store/types.ts';

const { createElement: h } = await import('react');
const { AuthProvider } = await import('../src/lib/store/auth-context.tsx');
const { CartProvider, useCart } = await import('../src/lib/store/cart-context.tsx');
const { default: CartDrawer } = await import('../src/components/store/CartDrawer.tsx');

const KEY = 'organikaly.cart';
const TOKEN = 'organikaly.token';
type Cart = ReturnType<typeof useCart>;

const product = (id: string, over = {}) => ({
  store_product_id: id,
  slug: id,
  name: id,
  image: '/x.webp',
  unit_price_paise: 10000,
  sellable_qty: 50,
  max_qty_per_order: null,
  ...over,
});

const open: { close: () => Promise<void> }[] = [];
/** One browser tab with the shop open. */
async function tab() {
  const held: { cart?: Cart } = {};
  const Probe = () => {
    held.cart = useCart();
    return null;
  };
  const screen = await show(h(AuthProvider, null, h(CartProvider, null, h(Probe), h(CartDrawer))));
  open.push(screen);
  return {
    ...screen,
    cart: () => held.cart!,
    qtys: () => Object.fromEntries(held.cart!.items.map((l) => [l.store_product_id, l.qty])),
  };
}
const savedQtys = () =>
  Object.fromEntries((JSON.parse(saved.get(KEY) ?? '[]') as { store_product_id: string; qty: number }[]).map((l) => [l.store_product_id, l.qty]));
/** The browser tells the OTHER tabs about a change. Here every tab hears it, which is harmless. */
const tellTabs = () => doing(() => win.dispatchEvent({ type: 'storage', key: KEY } as never));

beforeEach(() => {
  saved.clear();
  server(() => ({}));
});
afterEach(async () => {
  for (const s of open.splice(0)) await s.close();
});

// ── Guest: two tabs ─────────────────────────────────────────────────────────
test('guest: adding in a second tab keeps what the first tab added', async () => {
  const a = await tab();
  const b = await tab();
  await doing(() => a.cart().add(product('dal')));
  await doing(() => b.cart().add(product('oil')));
  assert.deepEqual(savedQtys(), { dal: 1, oil: 1 });
});

test('guest: the same product added in both tabs counts both, each once', async () => {
  const a = await tab();
  const b = await tab();
  await doing(() => a.cart().add(product('dal')));
  await doing(() => b.cart().add(product('dal')));
  assert.deepEqual(savedQtys(), { dal: 2 });
  assert.deepEqual(b.qtys(), { dal: 2 });
});

test('guest: changing or removing in one tab keeps the other tab\'s items', async () => {
  const a = await tab();
  await doing(() => a.cart().add(product('dal')));
  const b = await tab();
  await doing(() => b.cart().add(product('oil')));
  await doing(() => a.cart().updateQty('dal', 3));
  assert.deepEqual(savedQtys(), { dal: 3, oil: 1 });
  await doing(() => b.cart().add(product('atta')));
  await doing(() => a.cart().remove('dal'));
  assert.deepEqual(savedQtys(), { oil: 1, atta: 1 });
});

test('guest: a tab shows what another tab did, without a reload', async () => {
  const a = await tab();
  const b = await tab();
  await doing(() => a.cart().add(product('dal'), 2));
  await tellTabs();
  assert.deepEqual(b.qtys(), { dal: 2 });
});

// ── Signed in: quick taps ───────────────────────────────────────────────────
/** A server with a real cart: it clamps to stock, and answers only when told to. */
function shop(lines: Record<string, number>, stock = 50, limit: number | null = null) {
  const cart = new Map(Object.entries(lines));
  const waiting: (() => void)[] = [];
  const view = (): CartView =>
    ({
      items: [...cart].map(([id, qty]) => ({
        ...product(id, { sellable_qty: stock, max_qty_per_order: limit }),
        qty,
        line_total_paise: qty * 10000,
        member_line_total_paise: qty * 9000,
        in_stock: true,
        low_stock: false,
        members_only: false,
      })),
      is_member: false,
      member_savings_paise: [...cart.values()].reduce((n, q) => n + q * 1000, 0),
      subtotal_paise: [...cart.values()].reduce((n, q) => n + q * 10000, 0),
      coupon_code: null,
      coupon_discount_paise: 0,
      item_count: 0,
      notices: [],
    }) as unknown as CartView;
  const state = { slow: false, refuse: null as Refusal | null, stock };
  server(async (call: Asked) => {
    if (!call.path.startsWith('/store/cart')) return {};
    if (state.slow && call.method !== 'GET') {
      const gate = later<void>();
      waiting.push(() => gate.give());
      await gate.promise;
    }
    if (state.refuse && call.method !== 'GET') return state.refuse;
    const id = call.path.split('/')[4];
    if (call.method === 'PATCH') cart.set(id!, Math.min(Number(call.body!.qty), state.stock));
    if (call.method === 'DELETE') cart.delete(id!);
    return view();
  });
  return {
    state,
    cart,
    waiting: () => waiting.length,
    answerNext: async () => {
      waiting.shift()?.();
      await settle();
    },
    answerAll: async () => {
      while (waiting.length) {
        waiting.shift()!();
        await settle();
      }
    },
  };
}
const sentQtys = () => asked.filter((c) => c.method === 'PATCH').map((c) => c.body!.qty);

async function signedIn(lines: Record<string, number>, stock?: number, limit?: number) {
  saved.set(TOKEN, 'tok-1');
  const back = shop(lines, stock, limit);
  const t = await tab();
  back.state.slow = true;
  return { back, t };
}

test('signed in: three quick taps on plus end three higher', async () => {
  const { back, t } = await signedIn({ dal: 2 });
  await t.press(/Increase/);
  await t.press(/Increase/);
  await t.press(/Increase/);
  assert.deepEqual(t.qtys(), { dal: 5 }, 'the number on screen follows the taps at once');
  await back.answerAll();
  assert.equal(back.cart.get('dal'), 5);
  assert.deepEqual(t.qtys(), { dal: 5 });
});

test('signed in: one call at a time, only the latest number is sent, and no step back on screen', async () => {
  const { back, t } = await signedIn({ dal: 2, oil: 1 });
  await t.press(/Increase/);
  await t.press(/Increase/);
  await t.press(/Decrease/);
  await t.press(/Increase/);
  await doing(() => void t.cart().updateQty('oil', 4));
  assert.equal(back.waiting(), 1, 'the second line waits its turn');
  const seen = [t.qtys()];
  while (back.waiting()) {
    await back.answerNext();
    seen.push(t.qtys());
    assert.ok(back.waiting() <= 1);
  }
  for (const q of seen) assert.deepEqual(q, { dal: 4, oil: 4 });
  assert.deepEqual(sentQtys(), [3, 4, 4]);
  assert.deepEqual(Object.fromEntries(back.cart), { dal: 4, oil: 4 });
  assert.equal(t.cart().subtotalPaise, 80000);
  assert.equal(t.cart().busy, false);
});

test('signed in: the subtotal follows the number while it is being saved', async () => {
  const { back, t } = await signedIn({ dal: 2 });
  await t.press(/Increase/);
  assert.equal(t.cart().subtotalPaise, 30000);
  assert.equal(t.cart().memberSavingsPaise, 3000);
  assert.equal(t.cart().busy, true);
  await back.answerAll();
});

test('signed in: when stock ran out meanwhile, the server\'s number wins', async () => {
  const { back, t } = await signedIn({ dal: 2 });
  back.state.stock = 3;
  for (let i = 0; i < 4; i += 1) await t.press(/Increase/);
  assert.deepEqual(t.qtys(), { dal: 6 });
  await back.answerAll();
  assert.deepEqual(t.qtys(), { dal: 3 });
});

test('plus stops at the smaller of stock and the per-order limit', async () => {
  const t = await tab();
  await doing(() => t.cart().add(product('dal', { sellable_qty: 2, max_qty_per_order: 5 })));
  for (let i = 0; i < 4; i += 1) await t.press(/Increase/);
  assert.deepEqual(t.qtys(), { dal: 2 });
  assert.deepEqual(savedQtys(), { dal: 2 });
});

test('signed in: plus stops at the stock even when the per-order limit is higher', async () => {
  const { back, t } = await signedIn({ dal: 2 }, 3, 5);
  for (let i = 0; i < 4; i += 1) await t.press(/Increase/);
  assert.deepEqual(t.qtys(), { dal: 3 }, 'no number the shop cannot send');
  await back.answerAll();
  assert.deepEqual(sentQtys(), [3]);
});

test('signed in: a refused change puts the real number back and says why', async () => {
  const { back, t } = await signedIn({ dal: 2 });
  back.state.refuse = new Refusal(422, 'Product is not available');
  await t.press(/Increase/);
  await t.press(/Increase/);
  await back.answerAll();
  assert.deepEqual(t.qtys(), { dal: 2 });
  assert.match(t.text(), /Product is not available/);
});

test('signed in: remove takes the line away at once and stays removed', async () => {
  const { back, t } = await signedIn({ dal: 2, oil: 1 });
  await t.press(/Increase/);
  await t.press(/Remove dal/);
  assert.deepEqual(t.qtys(), { oil: 1 });
  while (back.waiting()) {
    await back.answerNext();
    assert.deepEqual(t.qtys(), { oil: 1 });
  }
  assert.deepEqual(Object.fromEntries(back.cart), { oil: 1 });
});

test('signing in in one tab moves both tabs to the account cart', async () => {
  const a = await tab();
  const b = await tab();
  await doing(() => a.cart().add(product('dal'), 2));
  await tellTabs();
  const back = shop({ oil: 1 });
  back.cart.set('dal', 2); // what the server holds after the merge
  saved.set(TOKEN, 'tok-1');
  await doing(() => win.dispatchEvent({ type: 'storage', key: TOKEN } as never));
  await settle();
  for (const t of [a, b]) assert.deepEqual(t.qtys(), { oil: 1, dal: 2 });
  assert.deepEqual(savedQtys(), {});
});

test('an item another tab adds while the cart moves to the account is not wiped', async () => {
  const line = (id: string, qty: number) => ({ ...product(id), qty });
  saved.set(KEY, JSON.stringify([line('dal', 2)]));
  saved.set(TOKEN, 'tok-1');
  server((call: Asked) => {
    if (call.path === '/store/cart/merge') saved.set(KEY, JSON.stringify([line('dal', 2), line('oil', 1)]));
    return { items: [], subtotal_paise: 0, notices: [] };
  });
  await tab();
  assert.ok(asked.some((c) => c.path === '/store/cart/merge'));
  assert.deepEqual(savedQtys(), { oil: 1 });
});

test('checkout asks for the price only once the last quantity change is saved', async () => {
  const { default: CheckoutView } = await import('../src/components/store/checkout/CheckoutView.tsx');
  const { FALLBACK_POLICY } = await import('../src/lib/store/policy-values.ts');
  saved.set(TOKEN, 'tok-1');
  saved.set('organikaly.customer', JSON.stringify({ id: 'c1', name: 'A', addresses: [] }));
  const back = shop({ dal: 2 });
  const held: { cart?: Cart } = {};
  const Probe = () => {
    held.cart = useCart();
    return null;
  };
  const Page = ({ paying }: { paying: boolean }) => (paying ? h(CheckoutView, { policy: FALLBACK_POLICY }) : null);
  const frame = (paying: boolean) => h(AuthProvider, null, h(CartProvider, null, h(Probe), h(Page, { paying })));
  const screen = await show(frame(false));
  open.push(screen);
  back.state.slow = true;
  await doing(() => void held.cart!.updateQty('dal', 3));
  await screen.redraw(frame(true));
  const pause = () => doing(() => new Promise((r) => setTimeout(r, 300)));
  await pause();
  const previews = () => asked.filter((c) => c.path === '/store/checkout/preview').length;
  assert.equal(previews(), 0, 'the server still holds the old quantity');
  await back.answerAll();
  await pause();
  assert.equal(previews(), 1);
});
