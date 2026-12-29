import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clubPaymentNotice,
  DEFAULT_FAILURE,
  MSG_UNAVAILABLE,
  outcomeNotice,
  runPayment,
  verifyOutcome,
  type GatewayOpenOptions,
  type GatewayResponse,
  type PaymentDeps,
} from '../src/lib/store/payment-flow.ts';
import type { RazorpayBlock } from '../src/lib/store/types.ts';

const block: RazorpayBlock = {
  key_id: 'rzp_test_x',
  order_id: 'order_1',
  amount: 46900,
  currency: 'INR',
  name: 'Organikally',
  description: 'Order STORE-0042',
  prefill: { name: 'A', email: 'a@x.test', contact: '9990001111' },
};
const resp: GatewayResponse = { razorpay_payment_id: 'pay_1', razorpay_order_id: 'order_1', razorpay_signature: 'sig' };

type Script = (o: GatewayOpenOptions) => void;

function deps(over: {
  load?: boolean | Error;
  open?: Script | 'refuse' | 'throw';
  verify?: (() => Promise<{ status: string }>)[];
}): PaymentDeps & { waits: number[]; verifyCalls: number } {
  const waits: number[] = [];
  const verifyQueue = [...(over.verify ?? [])];
  const d = {
    waits,
    verifyCalls: 0,
    load: async () => {
      if (over.load instanceof Error) throw over.load;
      return over.load ?? true;
    },
    open: (o: GatewayOpenOptions) => {
      if (over.open === 'refuse') return false;
      if (over.open === 'throw') throw new Error('boom');
      queueMicrotask(() => over.open && (over.open as Script)(o));
      return true;
    },
    verify: async () => {
      d.verifyCalls += 1;
      const next = verifyQueue.shift();
      if (!next) throw new Error('unexpected verify');
      return next();
    },
    wait: async (ms: number) => {
      waits.push(ms);
    },
  };
  return d;
}

const apiError = (status: number) => Object.assign(new Error('x'), { status });

test('paid: the window succeeds and the server says paid', async () => {
  const d = deps({ open: (o) => o.onSuccess(resp), verify: [async () => ({ status: 'paid' })] });
  assert.deepEqual(await runPayment(d, block, 'STORE-0042'), { kind: 'paid', orderCode: 'STORE-0042' });
});

test('the server saying "processing" is confirming, not paid and not failed', async () => {
  const d = deps({ open: (o) => o.onSuccess(resp), verify: [async () => ({ status: 'processing' })] });
  assert.deepEqual(await runPayment(d, block, 'S'), { kind: 'confirming', orderCode: 'S' });
});

test('a lost verify call is retried, then shows "confirming", never "failed"', async () => {
  const d = deps({
    open: (o) => o.onSuccess(resp),
    verify: [async () => Promise.reject(apiError(0)), async () => Promise.reject(apiError(503)), async () => Promise.reject(apiError(0))],
  });
  assert.deepEqual(await runPayment(d, block, 'S'), { kind: 'confirming', orderCode: 'S' });
  assert.equal(d.verifyCalls, 3);
  assert.deepEqual(d.waits, [1500, 3000]);
});

test('a verify call that fails once and then works ends as paid', async () => {
  const d = deps({
    open: (o) => o.onSuccess(resp),
    verify: [async () => Promise.reject(apiError(0)), async () => ({ status: 'paid' })],
  });
  assert.deepEqual(await runPayment(d, block, 'S'), { kind: 'paid', orderCode: 'S' });
});

test('a refused verify (bad signature, expired login) is not retried and shows "confirming"', async () => {
  for (const status of [400, 401, 404]) {
    const d = deps({ open: (o) => o.onSuccess(resp), verify: [async () => Promise.reject(apiError(status))] });
    assert.deepEqual(await runPayment(d, block, 'S'), { kind: 'confirming', orderCode: 'S' });
    assert.equal(d.verifyCalls, 1);
  }
});

test('closing the window without paying is "dismissed"', async () => {
  const d = deps({ open: (o) => o.onDismiss() });
  assert.deepEqual(await runPayment(d, block, 'S'), { kind: 'dismissed', orderCode: 'S' });
  assert.equal(d.verifyCalls, 0);
});

test('a failed attempt then closing the window is "failed" with the bank reason', async () => {
  const d = deps({
    open: (o) => {
      o.onFailed('Your card was declined');
      o.onDismiss();
    },
  });
  assert.deepEqual(await runPayment(d, block, 'S'), {
    kind: 'failed',
    orderCode: 'S',
    reason: 'Your card was declined',
  });
});

test('a failed attempt with no reason uses the default sentence', async () => {
  const d = deps({ open: (o) => (o.onFailed('  '), o.onDismiss()) });
  assert.deepEqual(await runPayment(d, block, 'S'), { kind: 'failed', orderCode: 'S', reason: DEFAULT_FAILURE });
});

test('a failed attempt followed by success is paid (the window stays open for a retry)', async () => {
  const d = deps({
    open: (o) => {
      o.onFailed('Insufficient funds');
      o.onSuccess(resp);
    },
    verify: [async () => ({ status: 'paid' })],
  });
  assert.equal((await runPayment(d, block, 'S')).kind, 'paid');
});

test('the window reporting dismiss after success does not change the result', async () => {
  const d = deps({
    open: (o) => {
      o.onSuccess(resp);
      o.onDismiss();
    },
    verify: [async () => ({ status: 'paid' })],
  });
  assert.equal((await runPayment(d, block, 'S')).kind, 'paid');
  assert.equal(d.verifyCalls, 1);
});

test('a second success callback verifies only once', async () => {
  const d = deps({
    open: (o) => {
      o.onSuccess(resp);
      o.onSuccess(resp);
    },
    verify: [async () => ({ status: 'paid' })],
  });
  await runPayment(d, block, 'S');
  assert.equal(d.verifyCalls, 1);
});

test('the script not loading, or the window not opening, is "unavailable" and nothing is charged', async () => {
  for (const o of [
    { load: false as const },
    { load: new Error('net') },
    { open: 'refuse' as const },
    { open: 'throw' as const },
  ]) {
    assert.deepEqual(await runPayment(deps(o), block, 'S'), { kind: 'unavailable', message: MSG_UNAVAILABLE });
  }
});

test('verifyOutcome alone: status values map as expected', async () => {
  const mk = (s: string) => ({ verify: async () => ({ status: s }), wait: async () => {} });
  assert.equal((await verifyOutcome(mk('paid'), resp, 'S')).kind, 'paid');
  assert.equal((await verifyOutcome(mk('whatever'), resp, 'S')).kind, 'confirming');
});

test('notices: nothing for paid, calm wording for confirming, never alarming', () => {
  assert.equal(outcomeNotice({ kind: 'paid', orderCode: 'S' }), null);
  assert.match(outcomeNotice({ kind: 'confirming', orderCode: 'S' })?.text ?? '', /do not pay again/);
  assert.match(outcomeNotice({ kind: 'dismissed', orderCode: 'S' })?.text ?? '', /saved/);
  assert.equal(
    outcomeNotice({ kind: 'failed', orderCode: 'S', reason: 'Card declined' })?.text,
    'Card declined. No order is lost: you can try again with the same or another payment method.',
  );
  assert.equal(outcomeNotice({ kind: 'unavailable', message: 'm' })?.tone, 'error');
});

test('the Club says why a payment failed, and does not speak of an order', () => {
  assert.equal(
    clubPaymentNotice({ kind: 'failed', orderCode: 'm1', reason: 'Card declined' }),
    'Card declined. You can try again with the same or another payment method.',
  );
  assert.equal(clubPaymentNotice({ kind: 'unavailable', message: MSG_UNAVAILABLE }), MSG_UNAVAILABLE);
  for (const kind of ['paid', 'confirming', 'dismissed'] as const) {
    assert.equal(clubPaymentNotice({ kind, orderCode: 'm1' }), null);
  }
});
