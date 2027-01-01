'use client';

// Client-side storefront API (STORE_CONTRACT §2.4). Reads the PUBLIC base and sends
// the customer JWT (typ:"customer", aud:"store", §8) as `Authorization: Bearer`.
// NEVER computes money as a source of truth — the backend total is authoritative;
// the client only displays the server's `*_paise`/INR values.

import { named } from './named.ts';
import type {
  CartView,
  CheckoutResponse,
  Customer,
  CouponValidation,
  Address,
  Paginated,
  StoreOrderView,
  PublicTrackOrder,
  Serviceability,
  PublicOffer,
  ShippingQuote,
  StoreConfig,
  StorefrontProductDetail,
  MembershipView,
  MembershipCheckoutResponse,
  MembershipVerifyResponse,
  WalletView,
  WalletPreview,
  PayResponse,
  ReturnOptions,
  ReturnView,
  UploadedPhoto,
  TicketCategory,
  TicketSummary,
  TicketView,
  OrderDocument,
  DeliveryFeedback,
  NotificationPrefs,
  RegisterResult,
  CheckoutPreview,
  PolicyValues,
} from './types';
import { extractDetail } from './errors.ts';

export const PUBLIC_API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? 'http://localhost:8000/api/v1';

export const TOKEN_KEY = 'organikaly.token';
export const CUSTOMER_KEY = 'organikaly.customer';
export const GUEST_CART_KEY = 'organikaly.cart';

export class ApiError extends Error {
  /** HTTP status; 0 when no answer arrived (offline, timed out, cancelled). */
  status: number;
  /** Set when status is 0: why there was no answer. */
  reason?: 'network' | 'timeout';
  constructor(status: number, message: string, reason?: 'network' | 'timeout') {
    super(message);
    this.status = status;
    this.reason = reason;
    this.name = 'ApiError';
  }
  /** We cannot tell whether the server acted (no answer, or it failed on its side). */
  get uncertain(): boolean {
    return this.status === 0 || this.status === 408 || this.status >= 500;
  }
}

/** Plain sentence for any thrown value. */
export function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  return fallback;
}

// Fired when the server refuses our token: the session is over. AuthProvider listens.
export const SESSION_EXPIRED_EVENT = 'organikaly:session-expired';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

type ReqOpts = {
  method?: string;
  body?: unknown;
  /** Multipart upload. Sent as is; the browser sets the Content-Type with its boundary. */
  form?: FormData;
  auth?: boolean;
  idempotencyKey?: string;
  signal?: AbortSignal;
  /** Give up after this long (default 30 s; uploads get longer). */
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 30_000;
const UPLOAD_TIMEOUT_MS = 90_000;

async function request<T>(path: string, opts: ReqOpts = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  let sentToken: string | null = null;
  if (opts.auth) {
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      sentToken = token;
    }
  }
  if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;

  // One controller for "caller cancelled" and "took too long".
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, opts.timeoutMs ?? (opts.form ? UPLOAD_TIMEOUT_MS : DEFAULT_TIMEOUT_MS));
  const onCallerAbort = () => controller.abort();
  if (opts.signal) {
    if (opts.signal.aborted) controller.abort();
    else opts.signal.addEventListener('abort', onCallerAbort, { once: true });
  }

  try {
    let res: Response;
    try {
      res = await fetch(`${PUBLIC_API_BASE}${path}`, {
        method: opts.method ?? 'GET',
        headers,
        body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
        signal: controller.signal,
      });
    } catch {
      if (timedOut) {
        throw new ApiError(0, 'That took too long. Please check your connection and try again.', 'timeout');
      }
      throw new ApiError(0, 'We could not reach the store. Please check your connection and try again.', 'network');
    }

    if (res.status === 204) return undefined as T;

    let data: unknown = null;
    let text = '';
    try {
      text = await res.text();
    } catch {
      // The connection dropped while the body was arriving.
      throw new ApiError(0, 'The connection dropped. Please try again.', 'network');
    }
    if (text) {
      try {
        data = named(JSON.parse(text));
      } catch {
        data = text;
      }
    }

    if (!res.ok) {
      if (res.status === 401 && sentToken && typeof window !== 'undefined') {
        // The token we sent was refused: that session is over. But if the shopper signed
        // in again (another tab, or while this call was in flight) the stored token is a
        // newer one, and a late refusal of the old token must not sign them out.
        let stillCurrent = true;
        try {
          stillCurrent = window.localStorage.getItem(TOKEN_KEY) === sentToken;
          if (stillCurrent) {
            window.localStorage.removeItem(TOKEN_KEY);
            window.localStorage.removeItem(CUSTOMER_KEY);
          }
        } catch {
          /* ignore */
        }
        if (stillCurrent) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      }
      throw new ApiError(res.status, extractDetail(data, res.status));
    }
    return data as T;
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', onCallerAbort);
  }
}

// ── Config / catalog (public) ──────────────────────────────────────────────
export const storeApi = {
  config: () => request<StoreConfig>('/store/config'),
  productReviews: (slug: string, page = 1) =>
    request<import('./types').ReviewsPage>(
      `/store/products/${encodeURIComponent(slug)}/reviews?page=${page}&page_size=10`,
    ),
  submitReview: (slug: string, body: { rating: number; title?: string; body: string }) =>
    request<{ id: string; status: string }>(
      `/store/products/${encodeURIComponent(slug)}/reviews`,
      { method: 'POST', body, auth: true },
    ),
  /** Each pack's first picture by product id, for lists that only know the id. */
  pictures: async (): Promise<Record<string, string>> => {
    const res = await request<{ items: { id: string; primary_image: string }[] }>(
      '/store/products?page_size=100',
    );
    return Object.fromEntries(res.items.map((p) => [p.id, p.primary_image]));
  },
  product: (slug: string) =>
    request<StorefrontProductDetail>(`/store/products/${encodeURIComponent(slug)}`),

  // ── Auth (§5.1) ──────────────────────────────────────────────────────────
  // The newer server answers 201 with the customer and a session; the older one answers
  // 202 with only a message. `terms_accepted` is the consent tick (required by the newer
  // server; the older one ignores it). `terms_version` is sent only when we know it.
  register: (body: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    /** "Email me offers and news". Sent only when ticked. */
    marketing_opt_in?: boolean;
      terms_accepted: boolean;
    terms_version?: string;
  }) => request<RegisterResult>('/store/auth/register', { method: 'POST', body }),

  // `identifier` is a mobile number or an email address.
  login: (body: { identifier: string; password: string }) =>
    request<{ customer: Customer; access_token: string }>('/store/auth/login', {
      method: 'POST',
      body,
    }),

  me: () => request<Customer>('/store/auth/me', { auth: true }),

  /** Sends a fresh verification email to the signed-in customer's address. */
  requestEmailVerification: () =>
    request<{ detail: string }>('/store/auth/request-verify', { method: 'POST', auth: true }),

  logout: () => request<{ detail: string }>('/store/auth/logout', { method: 'POST', auth: true }),

  // ── Your account: profile, password, email, data copy, closing it ──────────
  updateProfile: (body: { name?: string; phone?: string; birthday?: string }) =>
    request<Customer>('/store/auth/me', { method: 'PATCH', body, auth: true }),

  /** 403 for a wrong current password. Ends every session; the answer carries a fresh token for this one. */
  changePassword: (body: { current_password: string; new_password: string }) =>
    request<{ detail: string; access_token: string }>('/store/auth/me/change-password', {
      method: 'POST',
      body,
      auth: true,
    }),

  /** 202, always the same answer. The email changes only when the link sent to the new address is opened. */
  changeEmail: (body: { password: string; new_email: string }) =>
    request<{ detail: string }>('/store/auth/me/change-email', { method: 'POST', body, auth: true }),

  /** Public: opened from the link emailed to the new address. Ends every session. */
  confirmEmailChange: (token: string) =>
    request<{ detail: string }>('/store/auth/confirm-email-change', { method: 'POST', body: { token } }),

  /** Everything we hold about the signed-in customer (a JSON file on the server's side). */
  exportMyData: () => request<unknown>('/store/auth/me/export', { auth: true }),

  /** 403 for a wrong password, 409 (with the reason) while an order, refund or return is open. */
  requestAccountDeletion: (body: { password: string }) =>
    request<{ detail: string; due_at: string }>('/store/auth/me/delete-request', {
      method: 'POST',
      body,
      auth: true,
    }),

  /** Public, for people who cannot sign in. Always the same answer; nothing is erased by it. */
  privacyRequest: (body: { email: string; type: 'delete' | 'export' }) =>
    request<{ detail: string }>('/store/privacy-request', { method: 'POST', body }),

  /** The numbers the policy pages and the checkout refund line quote (public, cached 5 min). */
  policyValues: () => request<PolicyValues>('/store/policy-values'),

  forgotPassword: (identifier: string) =>
    request<{ detail: string }>('/store/auth/forgot-password', { method: 'POST', body: { identifier } }),

  resetPassword: (token: string, new_password: string) =>
    request<{ detail: string }>('/store/auth/reset-password', {
      method: 'POST',
      body: { token, new_password },
    }),

  verifyEmail: (token: string) =>
    request<{ detail: string }>('/store/auth/verify', { method: 'POST', body: { token } }),

  // ── Addresses (§5.1) ─────────────────────────────────────────────────────
  addresses: () => request<{ items: Address[] }>('/store/auth/addresses', { auth: true }),
  addAddress: (body: Address) =>
    request<Customer>('/store/auth/addresses', { method: 'POST', body, auth: true }),
  updateAddress: (id: string, body: Partial<Address>) =>
    request<Customer>(`/store/auth/addresses/${id}`, { method: 'PATCH', body, auth: true }),
  deleteAddress: (id: string) =>
    request<Customer>(`/store/auth/addresses/${id}`, { method: 'DELETE', auth: true }),

  // ── Cart (§5.3, customer) ────────────────────────────────────────────────
  getCart: () => request<CartView>('/store/cart', { auth: true }),
  addCartItem: (store_product_id: string, qty: number) =>
    request<CartView>('/store/cart/items', {
      method: 'POST',
      body: { store_product_id, qty },
      auth: true,
    }),
  updateCartItem: (store_product_id: string, qty: number) =>
    request<CartView>(`/store/cart/items/${store_product_id}`, {
      method: 'PATCH',
      body: { qty },
      auth: true,
    }),
  removeCartItem: (store_product_id: string) =>
    request<CartView>(`/store/cart/items/${store_product_id}`, { method: 'DELETE', auth: true }),
  mergeCart: (items: { store_product_id: string; qty: number }[]) =>
    request<CartView>('/store/cart/merge', {
      method: 'POST',
      body: { items },
      auth: true,
      idempotencyKey: newIdempotencyKey(),
    }),
  applyCoupon: (code: string) =>
    request<CartView>('/store/cart/coupon', { method: 'POST', body: { code }, auth: true }),
  removeCoupon: () => request<CartView>('/store/cart/coupon', { method: 'DELETE', auth: true }),

  // ── Coupon / shipping (§5.4) ─────────────────────────────────────────────
  validateCoupon: (body: {
    code: string;
    items?: { store_product_id: string; qty: number }[];
    subtotal_paise?: number;
  }) => request<CouponValidation>('/store/coupons/validate', { method: 'POST', body, auth: true }),

  serviceability: (pincode: string) =>
    request<Serviceability>(`/store/shipping/serviceability?pincode=${encodeURIComponent(pincode)}`),

  shippingQuote: (body: {
    pincode: string;
    subtotal_paise: number;
    coupon_code?: string;
    items?: { store_product_id: string; qty: number }[];
  }) => request<ShippingQuote>('/store/shipping/quote', { method: 'POST', body, auth: true }),

  // ── Checkout (§5.5) ──────────────────────────────────────────────────────
  /**
   * What checkout would charge, to the paisa, for this cart, coupon and coins. Reserves
   * nothing. The older server has no such call (404 or 405): callers fall back to the cart's
   * own totals.
   */
  checkoutPreview: (
    body: {
      redeem_coins: number;
      coupon_code?: string;
      /** The delivery pincode, so the fee follows the area. Sent only when a full one is known. */
      pincode?: string;
      items?: { store_product_id: string; qty: number }[];
    },
    signal?: AbortSignal,
  ) => request<CheckoutPreview>('/store/checkout/preview', { method: 'POST', body, auth: true, signal }),

  checkout: (
    body: {
      address_id?: string;
      shipping_address?: Address;
      coupon_code?: string;
      items?: { store_product_id: string; qty: number }[];
      redeem_coins?: number;
      /** What the buyer wants us to know about the order (up to 300 characters). Sent only when typed. */
      note?: string;
      /** The consent tick next to the Pay button. Not needed again once accepted for the current terms. */
      terms_accepted?: boolean;
      terms_version?: string;
    },
    idempotencyKey: string,
  ) =>
    request<CheckoutResponse>('/store/checkout', {
      method: 'POST',
      body,
      auth: true,
      idempotencyKey,
    }),

  verifyPayment: (body: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) =>
    request<{ status: 'paid' | 'processing'; order_code: string }>('/store/checkout/verify', {
      method: 'POST',
      body,
      auth: true,
    }),

  // ── Orders (§5.6) ────────────────────────────────────────────────────────
  orders: (params: { status?: string; page?: number; page_size?: number } = {}) => {
    const sp = new URLSearchParams();
    if (params.status) sp.set('status', params.status);
    if (params.page) sp.set('page', String(params.page));
    if (params.page_size) sp.set('page_size', String(params.page_size));
    const q = sp.toString();
    return request<Paginated<StoreOrderView>>(`/store/orders${q ? `?${q}` : ''}`, { auth: true });
  },
  order: (code: string) =>
    request<StoreOrderView>(`/store/orders/${encodeURIComponent(code)}`, { auth: true }),
  trackOrder: (token: string, signal?: AbortSignal) =>
    request<PublicTrackOrder>(`/store/orders/track?token=${encodeURIComponent(token)}`, { signal }),

  // ── Order lifecycle ──────────────────────────────────────────────────────
  cancelOrder: (code: string, reason?: string) =>
    request<StoreOrderView>(`/store/orders/${encodeURIComponent(code)}/cancel`, {
      method: 'POST',
      body: reason ? { reason } : {},
      auth: true,
    }),
  payOrder: (code: string) =>
    request<PayResponse>(`/store/orders/${encodeURIComponent(code)}/pay`, {
      method: 'POST',
      auth: true,
    }),
  orderDocuments: (code: string) =>
    request<{ documents: OrderDocument[] }>(`/store/orders/${encodeURIComponent(code)}/documents`, {
      auth: true,
    }),
  submitFeedback: (code: string, body: { rating: number; comment?: string }) =>
    request<DeliveryFeedback>(`/store/orders/${encodeURIComponent(code)}/feedback`, {
      method: 'POST',
      body,
      auth: true,
    }),

  // ── Returns and replacements ─────────────────────────────────────────────
  returnOptions: (code: string) =>
    request<ReturnOptions>(`/store/orders/${encodeURIComponent(code)}/return-options`, {
      auth: true,
    }),
  uploadReturnPhoto: (file: File | Blob, filename: string, signal?: AbortSignal) => {
    const form = new FormData();
    form.append('file', file, filename);
    return request<UploadedPhoto>('/store/uploads/return-photo', {
      method: 'POST',
      form,
      auth: true,
      signal,
    });
  },
  createReturn: (
    code: string,
    body: {
      kind: 'return' | 'replacement';
      reason: string;
      note?: string;
      lines: { sku_id: string; qty: number }[];
      photo_keys: string[];
    },
  ) =>
    request<ReturnView>(`/store/orders/${encodeURIComponent(code)}/returns`, {
      method: 'POST',
      body,
      auth: true,
    }),
  returns: (page = 1, pageSize = 20) =>
    request<Paginated<ReturnView>>(`/store/returns?page=${page}&page_size=${pageSize}`, {
      auth: true,
    }),
  getReturn: (code: string) =>
    request<ReturnView>(`/store/returns/${encodeURIComponent(code)}`, { auth: true }),
  cancelReturn: (code: string) =>
    request<ReturnView>(`/store/returns/${encodeURIComponent(code)}/cancel`, {
      method: 'POST',
      auth: true,
    }),

  // ── Support tickets ──────────────────────────────────────────────────────
  tickets: (page = 1, pageSize = 20) =>
    request<Paginated<TicketSummary>>(`/store/support/tickets?page=${page}&page_size=${pageSize}`, {
      auth: true,
    }),
  ticket: (code: string) =>
    request<TicketView>(`/store/support/tickets/${encodeURIComponent(code)}`, { auth: true }),
  createTicket: (body: {
    subject: string;
    body: string;
    category: TicketCategory;
    order_code?: string;
  }) => request<TicketView>('/store/support/tickets', { method: 'POST', body, auth: true }),
  /** The public complaint form. Sends the sign-in if there is one, so it shows in the account. */
  sendGrievance: (body: {
    name: string;
    email: string;
    phone?: string;
    order_code?: string;
    subject: string;
    body: string;
    website: string;
  }) =>
    request<{ code: string | null }>('/store/support/grievance', {
      method: 'POST',
      body,
      auth: true,
    }),
  replyTicket: (code: string, body: string) =>
    request<TicketView>(`/store/support/tickets/${encodeURIComponent(code)}/reply`, {
      method: 'POST',
      body: { body },
      auth: true,
    }),
  closeTicket: (code: string) =>
    request<TicketView>(`/store/support/tickets/${encodeURIComponent(code)}/close`, {
      method: 'POST',
      auth: true,
    }),

  // ── Notification settings ────────────────────────────────────────────────
  notificationPrefs: () =>
    request<NotificationPrefs>('/store/notifications/preferences', { auth: true }),
  updateNotificationPrefs: (body: Partial<NotificationPrefs>) =>
    request<NotificationPrefs>('/store/notifications/preferences', {
      method: 'PATCH',
      body,
      auth: true,
    }),

  // ── Offers and marketing email ───────────────────────────────────────────
  /** The offers that are live now. Public. */
  offers: () => request<{ items: PublicOffer[] }>('/store/offers'),

  /** The link at the bottom of an offers email. Nothing is sent on page load: the page asks first. */
  unsubscribeMarketing: (token: string) =>
    request<{ detail: string }>('/store/marketing/unsubscribe', { method: 'POST', body: { token } }),

  // ── Back-in-stock email: stop the alerts ─────────────────────────────────
  unsubscribeStockAlert: (token: string) =>
    request<{ detail: string }>('/store/stock-alerts/unsubscribe', {
      method: 'POST',
      body: { token },
    }),

  // ── Stock alerts (§5.7) ──────────────────────────────────────────────────
  subscribeStockAlert: (store_product_id: string, email: string) =>
    request<{ status: string }>('/store/stock-alerts', {
      method: 'POST',
      body: { store_product_id, email },
    }),

  // ── Organikally Club membership & Coins wallet (MEMBERSHIP_CONTRACT §7) ─────
  // GET /store/membership is Public: it always returns the plan, and includes the
  // caller's membership/wallet only when a customer token is present. `auth: true`
  // sends the Bearer token if there is one and is a harmless no-op for guests.
  getMembership: () => request<MembershipView>('/store/membership', { auth: true }),

  membershipCheckout: (
    body: { plan_id?: string; auto_renew?: boolean },
    idempotencyKey: string,
  ) =>
    request<MembershipCheckoutResponse>('/store/membership/checkout', {
      method: 'POST',
      body,
      auth: true,
      idempotencyKey,
    }),

  verifyMembership: (body: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) =>
    request<MembershipVerifyResponse>('/store/membership/verify', {
      method: 'POST',
      body,
      auth: true,
    }),

  getWallet: () => request<WalletView>('/store/wallet', { auth: true }),

  walletPreview: (body: { subtotal_paise: number; redeem_coins: number }) =>
    request<WalletPreview>('/store/wallet/preview', { method: 'POST', body, auth: true }),
};

export { newIdempotencyKey };
