// What the storefront sends to the server, call by call, checked against the server's own
// request models (organikally-backend/app/schemas/store/*.py and app/api/store/*.py).
// If a path, method, header or field name here changes, the server will not understand it.
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NEXT_PUBLIC_API_BASE = 'https://api.test/api/v1';

type Call = { url: string; method: string; headers: Record<string, string>; body: unknown; raw: unknown };

const calls: Call[] = [];
let queue: (() => Response | Promise<Response>)[] = [];
const store = new Map<string, string>();
const events: string[] = [];

(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
  dispatchEvent: (e: Event) => {
    events.push(e.type);
    return true;
  },
};

globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
  const headers = (init.headers ?? {}) as Record<string, string>;
  let body: unknown = undefined;
  if (typeof init.body === 'string') body = JSON.parse(init.body);
  calls.push({ url, method: init.method ?? 'GET', headers, body, raw: init.body });
  const next = queue.shift();
  return next ? next() : json({});
}) as typeof fetch;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

const { storeApi, ApiError, TOKEN_KEY, CUSTOMER_KEY, SESSION_EXPIRED_EVENT } = await import('../src/lib/store/client.ts');

const BASE = 'https://api.test/api/v1';
const last = () => calls[calls.length - 1]!;

function reset(token: string | null = 'tok-1') {
  calls.length = 0;
  queue = [];
  events.length = 0;
  store.clear();
  if (token) {
    store.set(TOKEN_KEY, token);
    store.set(CUSTOMER_KEY, '{"id":"c1"}');
  }
}

// ── Checkout and payment (app/api/store/checkout.py, schemas/store/checkout.py) ─────────
test('checkout: POST /store/checkout with Idempotency-Key, bearer token and only fields the server knows', async () => {
  reset();
  await storeApi.checkout(
    {
      shipping_address: {
        name: 'A',
        phone: '9990001111',
        line1: 'l1',
        line2: null,
        city: 'c',
        state: 's',
        pincode: '110001',
      },
      coupon_code: 'SAVE10',
    },
    'key-123',
  );
  const c = last();
  assert.equal(c.url, `${BASE}/store/checkout`);
  assert.equal(c.method, 'POST');
  assert.equal(c.headers['Idempotency-Key'], 'key-123');
  assert.equal(c.headers['Authorization'], 'Bearer tok-1');
  assert.equal(c.headers['Content-Type'], 'application/json');
  const allowed = new Set([
    'address_id',
    'shipping_address',
    'coupon_code',
    'items',
    'redeem_coins',
    'terms_accepted',
    'terms_version',
  ]);
  for (const k of Object.keys(c.body as object)) assert.ok(allowed.has(k), `unknown checkout field ${k}`);
  const addr = new Set(['label', 'name', 'phone', 'line1', 'line2', 'city', 'state', 'pincode', 'is_default']);
  for (const k of Object.keys((c.body as { shipping_address: object }).shipping_address)) {
    assert.ok(addr.has(k), `unknown address field ${k}`);
  }
});

test('checkout with a saved address sends address_id, no inline address', async () => {
  reset();
  await storeApi.checkout({ address_id: 'a1' }, 'k');
  assert.deepEqual(last().body, { address_id: 'a1' });
});

test('verify: POST /store/checkout/verify with exactly the three Razorpay fields', async () => {
  reset();
  const resp = { razorpay_payment_id: 'pay_1', razorpay_order_id: 'order_1', razorpay_signature: 'sig' };
  await storeApi.verifyPayment({ ...resp });
  assert.equal(last().url, `${BASE}/store/checkout/verify`);
  assert.equal(last().method, 'POST');
  assert.deepEqual(last().body, resp);
});

// ── Orders ──────────────────────────────────────────────────────────────────────────
test('orders list and detail', async () => {
  reset();
  await storeApi.orders({ status: 'pending_payment', page: 2, page_size: 20 });
  assert.equal(last().url, `${BASE}/store/orders?status=pending_payment&page=2&page_size=20`);
  assert.equal(last().method, 'GET');
  assert.equal(last().headers['Authorization'], 'Bearer tok-1');
  await storeApi.orders();
  assert.equal(last().url, `${BASE}/store/orders`);
  // The group of every order still waiting for money (pending_payment, created, payment_failed).
  await storeApi.orders({ status: 'awaiting_payment', page: 1, page_size: 20 });
  assert.equal(last().url, `${BASE}/store/orders?status=awaiting_payment&page=1&page_size=20`);
  await storeApi.order('STORE-0042');
  assert.equal(last().url, `${BASE}/store/orders/STORE-0042`);
});

test('an order code is escaped so it cannot change the path', async () => {
  reset();
  await storeApi.order('A/../B?x=1');
  assert.equal(last().url, `${BASE}/store/orders/A%2F..%2FB%3Fx%3D1`);
});

test('cancel: POST /store/orders/{code}/cancel with {} or {reason} (reason is at most 300 characters on the server)', async () => {
  reset();
  await storeApi.cancelOrder('STORE-1');
  assert.equal(last().url, `${BASE}/store/orders/STORE-1/cancel`);
  assert.equal(last().method, 'POST');
  assert.deepEqual(last().body, {});
  await storeApi.cancelOrder('STORE-1', 'changed my mind');
  assert.deepEqual(last().body, { reason: 'changed my mind' });
});

test('pay again: POST /store/orders/{code}/pay with no body and no content type', async () => {
  reset();
  await storeApi.payOrder('STORE-1');
  assert.equal(last().url, `${BASE}/store/orders/STORE-1/pay`);
  assert.equal(last().method, 'POST');
  assert.equal(last().raw, undefined);
  assert.equal(last().headers['Content-Type'], undefined);
});

test('documents, feedback and public tracking', async () => {
  reset();
  await storeApi.orderDocuments('STORE-1');
  assert.equal(last().url, `${BASE}/store/orders/STORE-1/documents`);
  await storeApi.submitFeedback('STORE-1', { rating: 5, comment: 'great' });
  assert.equal(last().url, `${BASE}/store/orders/STORE-1/feedback`);
  assert.deepEqual(last().body, { rating: 5, comment: 'great' });
  await storeApi.trackOrder('tok/en+1');
  assert.equal(last().url, `${BASE}/store/orders/track?token=tok%2Fen%2B1`);
  assert.equal(last().headers['Authorization'], undefined, 'the public tracking call never sends the login token');
});

// ── Returns (app/api/store/returns.py, schemas/store/lifecycle.py) ───────────────────────
test('returns: paths, methods and body field names', async () => {
  reset();
  await storeApi.returnOptions('STORE-1');
  assert.equal(last().url, `${BASE}/store/orders/STORE-1/return-options`);
  await storeApi.createReturn('STORE-1', {
    kind: 'replacement',
    reason: 'damaged',
    note: 'cracked',
    lines: [{ sku_id: 'sku1', qty: 1 }],
    photo_keys: ['k1'],
  });
  assert.equal(last().url, `${BASE}/store/orders/STORE-1/returns`);
  assert.equal(last().method, 'POST');
  assert.deepEqual(Object.keys(last().body as object).sort(), ['kind', 'lines', 'note', 'photo_keys', 'reason']);
  await storeApi.returns(2, 10);
  assert.equal(last().url, `${BASE}/store/returns?page=2&page_size=10`);
  await storeApi.getReturn('RET-1');
  assert.equal(last().url, `${BASE}/store/returns/RET-1`);
  await storeApi.cancelReturn('RET-1');
  assert.equal(last().url, `${BASE}/store/returns/RET-1/cancel`);
  assert.equal(last().method, 'POST');
});

test('photo upload: multipart field "file" to /store/uploads/return-photo, content type left to the browser', async () => {
  reset();
  await storeApi.uploadReturnPhoto(new Blob(['x'], { type: 'image/jpeg' }), 'a.jpg');
  assert.equal(last().url, `${BASE}/store/uploads/return-photo`);
  assert.equal(last().method, 'POST');
  assert.equal(last().headers['Content-Type'], undefined, 'the browser must add the multipart boundary itself');
  const form = last().raw as FormData;
  assert.ok(form instanceof FormData);
  const file = form.get('file') as File;
  assert.equal(file.name, 'a.jpg');
  assert.equal(last().headers['Authorization'], 'Bearer tok-1');
});

// ── Support and settings ────────────────────────────────────────────────────────────────
test('support tickets', async () => {
  reset();
  await storeApi.tickets(1, 20);
  assert.equal(last().url, `${BASE}/store/support/tickets?page=1&page_size=20`);
  await storeApi.createTicket({ subject: 's', body: 'b', category: 'order', order_code: 'STORE-1' });
  assert.equal(last().url, `${BASE}/store/support/tickets`);
  assert.deepEqual(Object.keys(last().body as object).sort(), ['body', 'category', 'order_code', 'subject']);
  await storeApi.ticket('TKT-1');
  assert.equal(last().url, `${BASE}/store/support/tickets/TKT-1`);
  await storeApi.replyTicket('TKT-1', 'hello');
  assert.equal(last().url, `${BASE}/store/support/tickets/TKT-1/reply`);
  assert.deepEqual(last().body, { body: 'hello' });
  await storeApi.closeTicket('TKT-1');
  assert.equal(last().url, `${BASE}/store/support/tickets/TKT-1/close`);
  assert.equal(last().method, 'POST');
});

test('notification settings and the stock-alert unsubscribe', async () => {
  reset();
  await storeApi.notificationPrefs();
  assert.equal(last().url, `${BASE}/store/notifications/preferences`);
  await storeApi.updateNotificationPrefs({ sms_updates: false });
  assert.equal(last().method, 'PATCH');
  assert.deepEqual(last().body, { sms_updates: false });
  await storeApi.unsubscribeStockAlert('tok');
  assert.equal(last().url, `${BASE}/store/stock-alerts/unsubscribe`);
  assert.deepEqual(last().body, { token: 'tok' });
  assert.equal(last().headers['Authorization'], undefined);
});

// ── Answers: errors, expired login, odd bodies ───────────────────────────────────────────
test('a FastAPI 422 list becomes one plain sentence', async () => {
  reset();
  queue.push(() =>
    json({ detail: [{ type: 'missing', loc: ['body', 'shipping_address', 'phone'], msg: 'Field required' }] }, 422),
  );
  await assert.rejects(storeApi.checkout({ address_id: 'x' }, 'k'), (e: unknown) => {
    assert.ok(e instanceof ApiError);
    assert.equal(e.status, 422);
    assert.equal(e.message, 'Phone: Field required');
    return true;
  });
});

test('the server\'s own sentence is shown for a 409, and an empty body falls back to a plain one', async () => {
  reset();
  queue.push(() => json({ detail: 'This checkout attempt is no longer active; please start again' }, 409));
  await assert.rejects(storeApi.checkout({ address_id: 'x' }, 'k'), /no longer active/);
  queue.push(() => new Response('', { status: 500 }));
  await assert.rejects(storeApi.order('X'), (e: unknown) => {
    assert.ok(e instanceof ApiError);
    assert.equal(e.status, 500);
    assert.equal(e.uncertain, true);
    assert.match(e.message, /on our side/);
    return true;
  });
});

test('a refused token ends the session once; a refusal of an OLD token does not sign out a newer login', async () => {
  reset('old');
  queue.push(() => json({ detail: 'Not authenticated' }, 401));
  await assert.rejects(storeApi.order('X'));
  assert.deepEqual(events, [SESSION_EXPIRED_EVENT]);
  assert.equal(store.get(TOKEN_KEY), undefined);

  // The shopper signs in again while a slow call, sent with the old token, is still out.
  reset('old');
  queue.push(async () => {
    store.set(TOKEN_KEY, 'new');
    store.set(CUSTOMER_KEY, '{"id":"c2"}');
    return json({ detail: 'Not authenticated' }, 401);
  });
  await assert.rejects(storeApi.order('X'));
  assert.deepEqual(events, [], 'no sign-out event');
  assert.equal(store.get(TOKEN_KEY), 'new');
});

test('a wrong password (no token sent) is not a session ending', async () => {
  reset(null);
  queue.push(() => json({ detail: 'Invalid credentials' }, 401));
  await assert.rejects(storeApi.login({ identifier: 'a@b.c', password: 'x' }), /Invalid credentials/);
  assert.deepEqual(events, []);
});

test('no answer at all is status 0 and "uncertain": money callers must check the real state', async () => {
  reset();
  queue.push(() => {
    throw new TypeError('network down');
  });
  await assert.rejects(storeApi.payOrder('STORE-1'), (e: unknown) => {
    assert.ok(e instanceof ApiError);
    assert.equal(e.status, 0);
    assert.equal(e.reason, 'network');
    assert.equal(e.uncertain, true);
    return true;
  });
});

test('a 204 and a non-JSON success body do not crash', async () => {
  reset();
  queue.push(() => new Response(null, { status: 204 }));
  assert.equal(await storeApi.cancelReturn('R'), undefined);
  queue.push(() => new Response('plain text', { status: 200 }));
  assert.equal(await storeApi.order('X'), 'plain text');
});

test('the verification email is requested with the login token and no body', async () => {
  reset();
  await storeApi.requestEmailVerification();
  assert.equal(last().url, `${BASE}/store/auth/request-verify`);
  assert.equal(last().method, 'POST');
  assert.equal(last().headers['Authorization'], 'Bearer tok-1');
  assert.equal(last().raw, undefined);
});

test('the public tracking answer carries no money and the page still gets what it needs', async () => {
  reset(null);
  // What the server sends behind the tracking link now: no totals, discounts, coupon, coins or refunds.
  queue.push(() =>
    json({
      id: 'o1',
      code: 'STORE-0042',
      status: 'shipped',
      payment_status: 'captured',
      items: [{ store_product_id: 'p1', name: 'Mustard Oil 1L', qty: 2, unit_price_paise: 21000, line_total_paise: 42000 }],
      shipping_address: { name: 'Asha', phone: '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20221111', line1: '', city: 'Delhi', state: 'Delhi', pincode: '110001' },
      shipment: { status: 'shipped', courier: 'Delhivery', awb: 'AWB1' },
      timeline: [{ status: 'shipped', at: '2026-12-23T10:00:00+00:00' }],
      events: [{ kind: 'status', status: 'shipped', at: '2026-12-23T10:00:00+00:00', title: 'Shipped', detail: null }],
      created_at: '2026-12-23T08:55:00+00:00',
    }),
  );
  const o = await storeApi.trackOrder('tok');
  assert.equal(o.code, 'STORE-0042');
  assert.equal(o.items[0]?.line_total_paise, 42000);
  assert.equal(o.shipment.courier, 'Delhivery');
  for (const k of ['total_paise', 'subtotal_paise', 'shipping_fee_paise', 'refund_total_paise', 'coupon_code']) {
    assert.equal(k in o, false, `${k} must not be expected on the tracking view`);
  }
});

test('checkout refusals reach the customer as the server\'s own sentence', async () => {
  reset();
  queue.push(() => json({ detail: 'You already have 5 unpaid orders. Pay for or cancel one before placing another' }, 409));
  await assert.rejects(
    storeApi.checkout({ address_id: 'a1' }, 'k1'),
    (e: unknown) =>
      e instanceof ApiError &&
      e.status === 409 &&
      e.message === 'You already have 5 unpaid orders. Pay for or cancel one before placing another',
  );
  queue.push(() => json({ detail: 'You can keep up to 20 saved addresses; delete one first' }, 409));
  await assert.rejects(
    storeApi.addAddress({ name: 'A', phone: '1', line1: 'l', city: 'c', state: 's', pincode: '110001' }),
    (e: unknown) => e instanceof ApiError && e.message === 'You can keep up to 20 saved addresses; delete one first',
  );
});


// ── Account, consent, coins, policy values (app/api/store/account.py, auth.py, checkout.py) ──
test('register sends the consent tick and terms version, no marketing field, and reads the new 201 session', async () => {
  reset(null);
  queue.push(() => json({ customer: { id: 'c1' }, access_token: 'tok-new' }, 201));
  const res = await storeApi.register({
    name: 'Asha',
    email: 'a@x.com',
    password: 'Passw0rd!x',
    terms_accepted: true,
    terms_version: '1',
  });
  assert.equal(last().url, `${BASE}/store/auth/register`);
  assert.equal(last().method, 'POST');
  assert.equal(last().headers['Authorization'], undefined);
  const allowed = new Set(['name', 'email', 'password', 'phone', 'marketing_opt_in', 'terms_accepted', 'terms_version']);
  for (const k of Object.keys(last().body as object)) assert.ok(allowed.has(k), `unknown register field ${k}`);
  assert.equal((last().body as { terms_accepted: boolean }).terms_accepted, true);
  assert.equal(res.access_token, 'tok-new');
});

test('register against the older server (202 with only a message) still resolves, with no session', async () => {
  reset(null);
  queue.push(() => json({ detail: 'Check your email' }, 202));
  const res = await storeApi.register({ name: 'A', email: 'a@x.com', password: 'Passw0rd!x', terms_accepted: true });
  assert.equal(res.access_token, undefined);
  assert.equal(res.detail, 'Check your email');
});

test('profile, password, email: paths, methods and exactly the fields the server reads', async () => {
  reset();
  await storeApi.updateProfile({ name: 'Asha', phone: '' });
  assert.equal(last().url, `${BASE}/store/auth/me`);
  assert.equal(last().method, 'PATCH');
  assert.deepEqual(last().body, { name: 'Asha', phone: '' });
  assert.equal(last().headers['Authorization'], 'Bearer tok-1');

  await storeApi.changePassword({ current_password: 'old', new_password: 'New1!aaa' });
  assert.equal(last().url, `${BASE}/store/auth/me/change-password`);
  assert.deepEqual(last().body, { current_password: 'old', new_password: 'New1!aaa' });

  await storeApi.changeEmail({ password: 'pw', new_email: 'n@x.com' });
  assert.equal(last().url, `${BASE}/store/auth/me/change-email`);
  assert.deepEqual(last().body, { password: 'pw', new_email: 'n@x.com' });
});

test('confirming a new email is public: POST {token}, no bearer token', async () => {
  reset();
  await storeApi.confirmEmailChange('tkn');
  assert.equal(last().url, `${BASE}/store/auth/confirm-email-change`);
  assert.equal(last().method, 'POST');
  assert.deepEqual(last().body, { token: 'tkn' });
  assert.equal(last().headers['Authorization'], undefined);
});

test('data copy, closing the account and the public privacy request', async () => {
  reset();
  await storeApi.exportMyData();
  assert.equal(last().url, `${BASE}/store/auth/me/export`);
  assert.equal(last().method, 'GET');
  assert.equal(last().headers['Authorization'], 'Bearer tok-1');

  await storeApi.requestAccountDeletion({ password: 'pw' });
  assert.equal(last().url, `${BASE}/store/auth/me/delete-request`);
  assert.equal(last().method, 'POST');
  assert.deepEqual(last().body, { password: 'pw' });

  await storeApi.privacyRequest({ email: 'a@x.com', type: 'delete' });
  assert.equal(last().url, `${BASE}/store/privacy-request`);
  assert.deepEqual(last().body, { email: 'a@x.com', type: 'delete' });
  assert.equal(last().headers['Authorization'], undefined);
});

test('a wrong password on the account forms is a 403 and must NOT sign the shopper out', async () => {
  reset();
  queue.push(() => json({ detail: 'That password is not correct' }, 403));
  await assert.rejects(
    () => storeApi.changePassword({ current_password: 'bad', new_password: 'New1!aaa' }),
    (e: unknown) => e instanceof ApiError && e.status === 403 && /not correct/.test(e.message),
  );
  assert.deepEqual(events, []);
  assert.equal(store.get(TOKEN_KEY), 'tok-1');
});

test('closing the account while something is open is a 409 with the server\'s reason', async () => {
  reset();
  queue.push(() => json({ detail: 'You have a paid order that has not been delivered yet.' }, 409));
  await assert.rejects(
    () => storeApi.requestAccountDeletion({ password: 'pw' }),
    (e: unknown) => e instanceof ApiError && e.status === 409 && /not been delivered/.test(e.message),
  );
});

test('price check: POST /store/checkout/preview with redeem_coins, coupon and bearer token, nothing else', async () => {
  reset();
  await storeApi.checkoutPreview({ redeem_coins: 120, coupon_code: 'SAVE10' });
  assert.equal(last().url, `${BASE}/store/checkout/preview`);
  assert.equal(last().method, 'POST');
  assert.equal(last().headers['Authorization'], 'Bearer tok-1');
  assert.equal(last().headers['Idempotency-Key'], undefined);
  assert.deepEqual(last().body, { redeem_coins: 120, coupon_code: 'SAVE10' });
});

test('policy values are public', async () => {
  reset();
  await storeApi.policyValues();
  assert.equal(last().url, `${BASE}/store/policy-values`);
  assert.equal(last().method, 'GET');
  assert.equal(last().headers['Authorization'], undefined);
});

test('the older server answers the price check with 404: the error carries the status the page keys on', async () => {
  reset();
  queue.push(() => json({ detail: 'Not Found' }, 404));
  await assert.rejects(
    () => storeApi.checkoutPreview({ redeem_coins: 0 }),
    (e: unknown) => e instanceof ApiError && e.status === 404,
  );
});
