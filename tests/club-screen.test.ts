// Buying the Club, on the real page: nobody is asked to pay twice, and the page finds out by
// itself when a payment is confirmed. Runs the real components (see support/screen.ts).
import test, { afterEach, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { asked, doing, later, payment, Refusal, saved, server, settle, show, win, type Asked } from './support/screen.ts';
import type { MembershipView } from '../src/lib/store/types.ts';

const { createElement: h } = await import('react');
const { AuthProvider } = await import('../src/lib/store/auth-context.tsx');
const { CartProvider } = await import('../src/lib/store/cart-context.tsx');
const { default: ClubGate } = await import('../src/components/store/membership/ClubGate.tsx');
const { ClubJoin } = await import('../src/components/store/membership/JoinCard.tsx');

const CONFIRMING = /We are confirming your payment\. Please do not pay again\./;
const plan = {
  id: 'plan1',
  name: 'Club',
  price_paise: 49900,
  duration_days: 365,
  member_discount_bps: 1000,
  member_discount_pct: 10,
  coin_redeem_value_paise: 100,
  max_redeem_pct_of_order: 20,
  welcome_coins: 100,
  benefits: ['Free delivery'],
} as unknown as MembershipView['plan'];
const membership = (id: string) => ({ id, status: 'active', expires_at: '2027-12-29T00:00:00Z', auto_renew: false, days_remaining: 365, is_renewal: false });

const visitor = { plan, membership: null, is_member: false, wallet: { balance_coins: 0 }, pending_purchase: false } as MembershipView;
const waiting = { ...visitor, pending_purchase: true } as MembershipView;
const member = (id = 'm1', over = {}) => ({ ...visitor, membership: membership(id), is_member: true, ...over }) as MembershipView;

const shop = { view: visitor as MembershipView | Refusal, start: null as unknown, verify: [] as unknown[] };
const reads = () => asked.filter((c) => c.path === '/store/membership').length;
const verifies = () => asked.filter((c) => c.path === '/store/membership/verify').length;
const cartReads = () => asked.filter((c) => c.path === '/store/cart').length;

let screen: Awaited<ReturnType<typeof show>>;
async function openPage(view: MembershipView | Refusal = visitor) {
  shop.view = view;
  screen = await show(
    h(AuthProvider, null, h(CartProvider, null, h(ClubGate, { questions: null, children: [h(ClubJoin, { key: 'top', plan }), h(ClubJoin, { key: 'end', plan, gold: true })] }))),
  );
}
/** Time passes on the page. */
async function pass(ms: number) {
  await doing(() => mock.timers.tick(ms));
  await settle();
}
const pay = async () => {
  await doing(() => payment.now!.handler({ razorpay_payment_id: 'pay_1', razorpay_order_id: 'order_1', razorpay_signature: 's' }));
  await settle();
};

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: Date.parse('2026-12-29T10:00:00Z') });
  saved.clear();
  saved.set('organikaly.token', 'tok-1');
  Object.assign(payment, { now: null, opened: 0 });
  Object.assign(shop, { view: visitor, start: null, verify: [] });
  server((call: Asked) => {
    if (call.path === '/store/membership') return shop.view;
    if (call.path === '/store/membership/checkout') {
      return shop.start ?? { membership: { ...membership('m2'), status: 'pending' }, razorpay: { key_id: 'k', order_id: 'order_1', amount: 49900, currency: 'INR' } };
    }
    if (call.path === '/store/membership/verify') return shop.verify.shift() ?? { status: 'processing', membership_id: 'm2' };
    if (call.path === '/store/wallet') return { balance_coins: 0, ledger: [] };
    return { items: [], subtotal_paise: 0, coupon_discount_paise: 0, notices: [] };
  });
});
afterEach(async () => {
  await screen.close();
  mock.timers.reset();
});

test('after paying, a lost confirmation is tried again and Join stays away', async () => {
  await openPage();
  shop.verify = [new Refusal(503, 'x'), new Refusal(503, 'x'), new Refusal(503, 'x')];
  await screen.press(/Join for/);
  await settle();
  await pay();
  assert.match(screen.text(), CONFIRMING);
  assert.equal(screen.button(/Join|Opening/), null);
  await pass(1500);
  await pass(3000);
  assert.equal(verifies(), 3);
  // The server has not heard of the payment, but this page saw it.
  assert.match(screen.text(), CONFIRMING);
  assert.equal(screen.button(/Join/), null);
});

test('after paying, "processing" is asked about again until the server says active', async () => {
  await openPage();
  shop.verify = [{ status: 'processing' }, { status: 'active' }];
  await screen.press(/Join for/);
  await settle();
  await pay();
  shop.view = member('m2');
  await pass(1500);
  assert.equal(verifies(), 2);
  assert.match(screen.text(), /365 days left/);
  assert.doesNotMatch(screen.text(), CONFIRMING);
});

test('while a payment is being confirmed the page asks by itself and turns into the member page', async () => {
  await openPage(waiting);
  assert.match(screen.text(), CONFIRMING);
  assert.equal(screen.button(/Join/), null);
  const before = reads();
  await pass(10_000);
  assert.equal(reads(), before + 1);
  const carts = cartReads();
  shop.view = member();
  await pass(10_000);
  assert.match(screen.text(), /365 days left/);
  assert.equal(cartReads(), carts + 1, 'the cart gets the member prices at once');
  const after = reads();
  await pass(60_000);
  assert.equal(reads(), after, 'nothing left to wait for');
});

test('the page asks less often after a few minutes', async () => {
  await openPage(waiting);
  for (let i = 0; i < 20; i += 1) await pass(10_000);
  const before = reads();
  for (let i = 0; i < 6; i += 1) await pass(10_000);
  assert.equal(reads() - before, 2);
});

test('coming back to the tab asks at once', async () => {
  await openPage();
  await pass(5000);
  const before = reads();
  shop.view = waiting; // paid in the bank's app, then came back
  await doing(() => win.dispatchEvent({ type: 'focus' }));
  await settle();
  assert.equal(reads(), before + 1);
  assert.match(screen.text(), CONFIRMING);
  assert.equal(screen.button(/Join/), null);
});

test('a failed refresh does not bring Join back', async () => {
  await openPage(waiting);
  shop.view = new Refusal(503, 'x');
  await pass(10_000);
  await screen.press(/Check again/);
  await settle();
  assert.match(screen.text(), CONFIRMING);
  assert.equal(screen.button(/Join/), null);
});

test('refused because the last payment went through: the sentence and the membership show', async () => {
  await openPage();
  shop.start = new Refusal(409, 'Your earlier payment went through and your membership is active.');
  await doing(() => void (shop.view = member()));
  await screen.press(/Join for/);
  await settle();
  assert.equal(payment.opened, 0);
  assert.match(screen.text(), /Your earlier payment went through and your membership is active\./);
  assert.match(screen.text(), /365 days left/);
});

test('refused because a payment is being confirmed: the sentence shows and Join goes', async () => {
  await openPage();
  shop.start = new Refusal(409, 'Your last payment is still being confirmed. Please do not pay again.');
  shop.view = waiting;
  await screen.press(/Join for/);
  await settle();
  assert.match(screen.text(), /Your last payment is still being confirmed\. Please do not pay again\./);
  assert.equal(screen.button(/Join/), null);
  shop.view = member();
  await pass(10_000);
  assert.doesNotMatch(screen.text(), /do not pay again/);
});

test('a renewal waits the same way, and ends when the new year has started', async () => {
  await openPage(member('m1'));
  await screen.press(/Renew for/);
  await settle();
  shop.verify = [{ status: 'processing' }, { status: 'processing' }, { status: 'processing' }];
  await pay();
  assert.match(screen.text(), CONFIRMING);
  assert.equal(screen.button(/Renew|Opening/), null);
  await pass(1500);
  await pass(3000);
  await pass(10_000);
  assert.match(screen.text(), CONFIRMING, 'still the old membership');
  shop.view = member('m2');
  await pass(10_000);
  assert.doesNotMatch(screen.text(), CONFIRMING);
  assert.ok(screen.button(/Renew for/));
});

test('closing the payment window leaves Join in place, and the server is asked once more', async () => {
  await openPage();
  await screen.press(/Join for/);
  await settle();
  const before = reads();
  await doing(() => payment.now!.modal.ondismiss());
  await settle();
  assert.ok(screen.button(/Join for/));
  assert.equal(reads(), before + 1);
});

test('two quick presses on Join open one payment', async () => {
  await openPage();
  await screen.press(/Join for/, 2);
  await settle();
  assert.equal(payment.opened, 1);
});

test('the page has several Join buttons: pressing two of them opens one payment', async () => {
  await openPage();
  const answer = later<object>();
  shop.start = answer.promise; // the server is still asking Razorpay about earlier payments
  await screen.press(/Join for/);
  await screen.press(/Join for/); // the other button: the first one now says "Opening"
  answer.give({ membership: { ...membership('m2'), status: 'pending' }, razorpay: { key_id: 'k', order_id: 'order_1', amount: 49900, currency: 'INR' } });
  await settle();
  assert.equal(asked.filter((c) => c.path === '/store/membership/checkout').length, 1);
  assert.equal(payment.opened, 1);
});

test('when the membership cannot be read, Join is not offered and the page asks again by itself', async () => {
  await openPage(new Refusal(503, 'x')); // for example a reload just after paying, on a poor line
  assert.equal(screen.button(/Join/), null);
  assert.ok(screen.button(/Check again/));
  shop.view = visitor;
  await pass(30_000);
  assert.ok(screen.button(/Join for/));
  assert.equal(screen.button(/Check again/), null);
});

test('refused, and the membership cannot be read either: the sentence shows and Join stays away', async () => {
  await openPage();
  shop.start = new Refusal(409, 'Your earlier payment is still being confirmed. Please do not pay again.');
  shop.view = new Refusal(503, 'x');
  await screen.press(/Join for/);
  await settle();
  assert.match(screen.text(), /Your earlier payment is still being confirmed/);
  assert.equal(screen.button(/Join/), null);
  shop.view = member();
  await pass(30_000);
  assert.match(screen.text(), /365 days left/);
});

test('signing out and in again asks before Join is offered', async () => {
  await openPage();
  const signIn = async (token: string | null) => {
    if (token) saved.set('organikaly.token', token);
    else saved.delete('organikaly.token');
    await doing(() => win.dispatchEvent({ type: 'storage', key: 'organikaly.token' } as never));
  };
  await signIn(null);
  await settle();
  const answer = later<MembershipView>();
  shop.view = answer.promise as never;
  await signIn('tok-2');
  assert.equal(screen.button(/Join/), null);
  answer.give(waiting);
  await settle();
  assert.match(screen.text(), CONFIRMING);
});
