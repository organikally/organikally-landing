// Storefront types — mirror the backend STORE_CONTRACT (§3 enums, §5 response shapes).
// Money is integer paise everywhere (§0.1); the `*_paise` field is canonical, the
// bare INR number is display-only.

export type StoreOrderStatus =
  | 'created'
  | 'pending_payment'
  | 'paid'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'payment_failed'
  | 'cancelled'
  | 'refunded';

export type PaymentStatus =
  | 'created'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'refunded'
  | 'partially_refunded';

export type ShipmentStatus = 'pending' | 'packed' | 'shipped' | 'delivered' | 'returned';

export type CouponType = 'percent' | 'fixed' | 'free_shipping';

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
};

// §5.2 StorefrontProduct (list item, includes live stock)
export type StorefrontProduct = {
  id: string;
  slug: string;
  name: string;
  /** The short kitchen name staff gave for cards. */
  short_name?: string | null;
  subtitle?: string | null;
  category: string;
  price_paise: number;
  price: number;
  compare_at_price_paise?: number | null;
  compare_at_price?: number | null;
  /** What a Club member pays for one pack; null when the club changes nothing. */
  member_price_paise?: number | null;
  members_only?: boolean;
  currency: string;
  primary_image: string;
  images: string[];
  video_url?: string | null;
  badges: string[];
  featured: boolean;
  is_hero: boolean;
  sku_code?: string | null;
  pack_size?: string | null;
  unit?: string | null;
  in_stock: boolean;
  low_stock: boolean;
  sellable_qty: number;
  max_qty_per_order?: number | null;
  rating_avg?: number | null;
  rating_count?: number;
};

// Reviews (REVIEWS CONTRACT §3)
export type ReviewItem = {
  id: string;
  customer_name: string;
  rating: number;
  title?: string | null;
  body: string;
  verified_purchase: boolean;
  created_at: string;
};

export type ReviewSummary = {
  average: number | null;
  count: number;
  histogram: Record<string, number>;
};

export type ReviewsPage = Paginated<ReviewItem> & { summary: ReviewSummary };

// §5.2 StorefrontProductDetail = StorefrontProduct + SEO/long-copy fields
export type StorefrontProductDetail = StorefrontProduct & {
  description: string;
  ingredients?: string | null;
  allergen?: string | null;
  shelf_life?: string | null;
  storage?: string | null;
  nutrition_per?: string | null;
  nutrition_rows?: { label: string; value: string; sub?: boolean }[];
  og_image?: string | null;
  gtin?: string | null;
  brand: string;
  canonical_path: string;
  seo_title?: string | null;
  seo_description?: string | null;
  related?: StorefrontProduct[];
};

// `slug` and `updated_at` come from the newer server; the older one sends only the first
// three, so read them through lib/store/categories (which derives a slug when it is missing).
export type StoreCategory = {
  key: string;
  label: string;
  count: number;
  slug?: string;
  updated_at?: string | null;
};

// GET /store/policy-values: the numbers the shipping, refund and FAQ pages quote.
export type ServiceableArea =
  | { mode: 'all' }
  | { mode: 'list'; pincode_count: number }
  | { mode: 'prefix'; pincode_prefixes: string[] };

export type PolicyValues = {
  flat_fee_paise: number;
  free_shipping_threshold_paise: number;
  return_window_hours: number;
  serviceable_area: ServiceableArea;
  terms_version: string;
  privacy_response_days: number;
};

// Recipes (RECIPES CONTRACT §2) — card on the listing, detail on /recipes/[slug].
export type RecipeCard = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  recipe_type: string;
  hero_image: string;
  prep_min: number;
  cook_min: number;
  total_min: number;
  servings: number;
  difficulty: string;
  tags: string[];
  featured: boolean;
  /** In the list only: the shop products it uses, most important first. */
  product_slugs?: string[];
};

export type RecipeIngredientGroup = { heading?: string | null; items: string[] };

export type RecipeDetail = RecipeCard & {
  description: string;
  ingredients: RecipeIngredientGroup[];
  steps: string[];
  tips: string[];
  author: string;
  seo_title?: string | null;
  seo_description?: string | null;
  og_image?: string | null;
  video_url?: string | null;
  canonical_path: string;
  created_at?: string;
  updated_at?: string;
  related_products: StorefrontProduct[];
};

export type RecipeType = { key: string; label: string; count: number };

// §5.2 GET /store/config (public)
export type StoreConfig = {
  store_enabled: boolean;
  currency: string;
  flat_fee_paise: number;
  flat_fee: number;
  free_shipping_threshold_paise: number;
  free_shipping_threshold: number;
  razorpay_key_id?: string | null;
  support_email: string;
  support_phone?: string | null;
  low_stock_threshold: number;
};

export type SitemapEntry = { slug: string; updated_at: string };

// GET /store/sitemap also lists the category pages (newer server only).
export type SitemapCategory = { slug: string; updated_at?: string | null };

// §4.1 Address (embedded)
export type Address = {
  id?: string;
  label?: string | null;
  name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  is_default?: boolean;
};

// §5.1 customer response
export type Customer = {
  id: string;
  name: string;
  /** "" for an account made with a mobile number alone. */
  email: string;
  mobile?: string;
  phone?: string | null;
  email_verified: boolean;
  status: 'active' | 'blocked' | 'deletion_requested' | 'erased';
  addresses: Address[];
  default_address_id?: string | null;
  marketing_opt_in: boolean;
  /** A new email waiting for its confirmation link to be opened (newer server). */
  pending_email?: string | null;
  /** The terms version the customer accepted, and whether they did (newer server). */
  terms_version?: string | null;
  terms_accepted?: boolean;
  created_at: string;
  /** "MM-DD", for the Club birthday treat. */
  birthday?: string | null;
};

// POST /store/auth/register: 201 with a session on the newer server. The older one answers
// 202 with only a message and no session.
export type RegisterResult = {
  detail?: string;
  customer?: Customer;
  access_token?: string;
};

// POST /store/checkout/preview: what checkout would charge, to the paisa, reserving nothing.
export type CheckoutPreview = {
  subtotal_paise: number;
  member_discount_paise: number;
  coupon_code: string | null;
  coupon_discount_paise: number;
  coupon_error: string | null;
  /** The automatic offer that applied, if any (newer server). */
  offer_name?: string | null;
  offer_discount_paise?: number;
  coin_discount_paise: number;
  shipping_fee_paise: number;
  /** The delivery terms actually used for the pincode sent (newer server). */
  flat_fee_paise?: number;
  free_shipping_threshold_paise?: number | null;
  total_paise: number;
  is_member: boolean;
  wallet_balance_coins: number;
  coins_requested: number;
  effective_coins: number;
  max_redeemable_coins: number;
  per_coin_paise: number;
  coins_adjusted: boolean;
  below_minimum_charge: boolean;
  /** An admin has allowed this account to place Rs 1 test orders. */
  test_order?: boolean;
};

// §5.3 CartView
export type CartNotice = {
  code: string;
  message: string;
  store_product_id?: string | null;
};

export type CartViewItem = {
  store_product_id: string;
  slug: string;
  name: string;
  image: string;
  qty: number;
  unit_price_paise: number;
  unit_price: number;
  line_total_paise: number;
  line_total: number;
  in_stock: boolean;
  low_stock: boolean;
  sellable_qty: number;
  max_qty_per_order?: number | null;
  member_unit_price_paise?: number | null;
  member_line_total_paise?: number | null;
  members_only?: boolean;
};

export type CartView = {
  is_member?: boolean;
  member_savings_paise?: number;
  items: CartViewItem[];
  subtotal_paise: number;
  subtotal: number;
  coupon_code?: string | null;
  coupon_discount_paise: number;
  coupon_free_delivery?: boolean;
  coupon_discount: number;
  /** An automatic offer the server applied to this cart, if it says so (newer server). */
  offer_name?: string | null;
  offer_discount_paise?: number;
  item_count: number;
  currency: string;
  notices?: CartNotice[];
};

// §5.4 coupon validate
export type CouponValidation = {
  valid: boolean;
  code: string;
  type?: CouponType;
  discount_paise: number;
  discount: number;
  free_shipping?: boolean;
  message: string;
};

// §5.4 shipping quote
export type ShippingQuote = {
  serviceable: boolean;
  pincode: string;
  flat_fee_paise?: number;
  free_shipping_threshold_paise?: number;
  coupon_discount_paise?: number;
  post_coupon_subtotal_paise?: number;
  shipping_fee_paise?: number;
  shipping_fee?: number;
  free_shipping_applied?: boolean;
};

/** What a pincode says about its address. City and state are null when they are not certain. */
export type PincodePlace = {
  city: string | null;
  state: string | null;
  states: string[];
  /** Known cities that cannot belong to the pincode, in small letters. */
  wrong_cities: string[];
};

export type Serviceability = {
  pincode: string;
  serviceable: boolean;
  /** Delivery terms for the area this pincode is in (newer server). Null area = store-wide. */
  flat_fee_paise?: number;
  free_shipping_threshold_paise?: number | null;
  area_name?: string | null;
  transit?: string | null;
  place?: PincodePlace | null;
};

// §5.5 checkout response. `razorpay.order_id` is null for a free order (total 0):
// there is nothing to pay, so the payment window must not open.
export type CheckoutResponse = {
  /** What was asked for and what was used (newer server): they differ when the balance moved. */
  coins_requested?: number;
  coins_applied?: number;
  store_order: StoreOrderView;
  razorpay: (Omit<RazorpayBlock, 'order_id'> & { order_id: string | null }) | null;
};

export type StoreOrderLineItem = {
  store_product_id: string;
  sku_id?: string;
  name: string;
  slug: string;
  image: string;
  category?: string;
  qty: number;
  unit_price_paise: number;
  line_total_paise: number;
};

export type CourierStage =
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'undelivered'
  | 'rto'
  | 'cancelled';

// §5.6 StoreOrderView
export type StoreShipmentView = {
  status: ShipmentStatus;
  courier?: string | null;
  awb?: string | null;
  tracking_url?: string | null;
  shipped_at?: string | null;
  delivered_at?: string | null;
  returned_at?: string | null;
  tracking_status?: string | null;
  tracking_stage?: CourierStage | null;
  last_tracking_at?: string | null;
};

export type OrderEvent = {
  kind: 'status' | 'tracking' | 'refund';
  status: string | null;
  at: string | null;
  title: string;
  detail?: string | null;
};

export type ReturnWindow = {
  eligible: boolean;
  reason: string | null;
  closes_at: string | null;
  window_hours: number;
};

export type DeliveryFeedback = {
  id: string;
  order_id: string;
  order_code: string;
  rating: number;
  comment?: string | null;
  created_at: string;
};

export type StoreOrderView = {
  id: string;
  code: string;
  status: StoreOrderStatus;
  payment_status: PaymentStatus;
  items: StoreOrderLineItem[];
  subtotal_paise: number;
  subtotal: number;
  coupon_code?: string | null;
  coupon_discount_paise: number;
  /** The automatic offer on this order, and the note the buyer left (newer server). */
  offer_name?: string | null;
  offer_discount_paise?: number;
  customer_note?: string | null;
  is_member_order?: boolean;
  paid_with?: { method: string; label: string } | null;
  member_discount_paise?: number;
  coin_discount_paise?: number;
  coins_redeemed?: number;
  coins_earned?: number;
  shipping_fee_paise: number;
  total_paise: number;
  total: number;
  currency: string;
  shipping_address: Address;
  shipment: StoreShipmentView;
  refund_total_paise: number;
  refund_pending_paise?: number;
  cancel_requested?: boolean;
  timeline?: { status: string; at: string | null }[];
  events?: OrderEvent[];
  can_cancel?: boolean;
  can_pay?: boolean;
  is_replacement?: boolean;
  has_invoice?: boolean;
  invoice_number?: string | null;
  created_at: string;
  paid_at?: string | null;
  /** The days the parcel should arrive between; null when nothing is on its way. */
  expected_from?: string | null;
  expected_by?: string | null;
  // Only on GET /store/orders/{code}:
  returns?: ReturnView[];
  return_window?: ReturnWindow;
  feedback?: DeliveryFeedback | null;
};

// GET /store/orders/track?token=: the view behind the shareable tracking link. The server
// leaves out all money (totals, discounts, coupon, coins, refunds) and the account actions
// (cancel, pay, invoice), and cuts the address to a first name, a masked phone and the
// city. Only what is listed here can be relied on.
export type PublicTrackOrder = Pick<
  StoreOrderView,
  | 'id'
  | 'code'
  | 'status'
  | 'payment_status'
  | 'items'
  | 'shipping_address'
  | 'shipment'
  | 'timeline'
  | 'events'
  | 'cancel_requested'
  | 'created_at'
  | 'expected_from'
  | 'expected_by'
>;

// POST /store/orders/{code}/pay
export type PayResponse = {
  status: 'payable' | 'paid';
  store_order: StoreOrderView;
  razorpay: RazorpayBlock | null;
};

// ── Returns and replacements ─────────────────────────────────────────────
export type ReturnKind = 'return' | 'replacement';
export type ReturnReason = 'damaged' | 'leaking' | 'wrong_item' | 'expired' | 'defective';
export type ReturnStatus =
  | 'requested'
  | 'approved'
  | 'rejected'
  | 'received'
  | 'refunded'
  | 'replaced'
  | 'cancelled';

export type ReturnView = {
  id: string;
  code: string;
  order_id: string;
  order_code: string;
  kind: ReturnKind;
  reason: ReturnReason;
  note?: string | null;
  status: ReturnStatus;
  lines: {
    sku_id: string;
    store_product_id?: string;
    name: string;
    qty: number;
    unit_price_paise: number;
    refunded_qty: number;
    replaced_qty: number;
  }[];
  photo_count: number;
  photo_urls: string[];
  rejection_reason?: string | null;
  refunded_paise: number;
  refund_pending_paise: number;
  replacement_order_code?: string | null;
  pickup_courier?: string | null;
  pickup_awb?: string | null;
  timeline: { status: string; at: string | null }[];
  created_at: string;
  updated_at: string;
};

export type ReturnOptions = {
  eligible: boolean;
  reason: string | null;
  window_hours: number;
  closes_at: string | null;
  reasons: ReturnReason[];
  photos_required: boolean;
  lines: { sku_id: string; name: string; qty: number; returnable_qty: number }[];
};

export type UploadedPhoto = { key: string; content_type: string; size: number };

// ── Support tickets ──────────────────────────────────────────────────────
export type TicketCategory =
  | 'order'
  | 'payment'
  | 'delivery'
  | 'product'
  | 'return_refund'
  | 'account'
  | 'grievance'
  | 'other';
export type TicketStatus = 'open' | 'awaiting_customer' | 'resolved' | 'closed';

export type TicketMessage = {
  id: string;
  author: 'customer' | 'staff';
  body: string;
  at: string;
};

export type TicketSummary = {
  id: string;
  code: string;
  subject: string;
  category: TicketCategory;
  order_code?: string | null;
  status: TicketStatus;
  customer_unread: boolean;
  message_count: number;
  last_message: { author: 'customer' | 'staff'; at: string; preview: string } | null;
  created_at: string;
  updated_at: string;
  resolved_at?: string | null;
};

export type TicketView = Omit<TicketSummary, 'last_message'> & { messages: TicketMessage[] };

// ── Invoices ─────────────────────────────────────────────────────────────
export type OrderDocument = {
  id: string;
  kind: 'invoice' | 'credit_note';
  number: string;
  order_id: string;
  order_code: string;
  issued_at: string;
  total_paise: number;
  taxable_paise: number;
  tax_paise: number;
  ref_invoice_number?: string | null;
  reason?: string | null;
  url: string;
  expires_at: string;
};

// ── Seller details (GET /store/legal). null = not filled in: keep the placeholder.
export type LegalDetails = {
  legal_name: string | null;
  trade_name: string | null;
  address: {
    line1: string | null;
    line2: string | null;
    city: string | null;
    state: string | null;
    state_code: string | null;
    pincode: string | null;
    formatted: string | null;
  };
  gstin: string | null;
  fssai: string | null;
  grievance_officer: {
    name: string | null;
    designation: string | null;
    email: string | null;
    phone: string | null;
  };
  support_email: string | null;
  support_phone: string | null;
  complete: boolean;
  missing: string[];
};

export type NotificationPrefs = {
  order_updates: boolean;
  membership: boolean;
  promotions: boolean;
  back_in_stock: boolean;
  cart_reminders: boolean;
  /** "Email me offers and news" (newer server). */
  marketing_emails?: boolean;
  sms_updates: boolean;
  whatsapp_updates: boolean;
};

// ── Organikally Club membership & Organikally Coins wallet ────────────────────
// (MEMBERSHIP_CONTRACT §7). Money is integer paise (§0.1); the bare INR `price`
// and the `*_pct` fields are display-only derivations of the paise/bps fields.

export type MembershipStatus = 'pending' | 'active' | 'expired' | 'cancelled';

export type CoinReason =
  | 'earn'
  | 'redeem'
  | 'redeem_release'
  | 'welcome_bonus'
  | 'admin_adjust'
  | 'refund_reversal'
  | 'renewal_bonus'
  | 'birthday_bonus';

// The single admin-editable "club product". Every number here is admin-driven —
// the storefront reads them, never hardcodes them.
export type MembershipPlan = {
  id: string;
  name: string;
  slug: string;
  price_paise: number;
  price: number;
  duration_days: number;
  free_delivery_for_members: boolean;
  member_discount_bps: number;
  member_discount_pct: number;
  coin_earn_paise_per_coin: number;
  member_earn_multiplier_pct: number;
  coin_redeem_value_paise: number;
  non_member_redeem_pct: number;
  max_redeem_pct_of_order: number;
  welcome_coins: number;
  /** Given once a year on the member's birthday (newer server). */
  birthday_coins?: number;
  benefits: string[];
  active: boolean;
};

// The caller's own membership — present in MembershipView only for an authed customer.
export type CustomerMembership = {
  id: string;
  status: MembershipStatus;
  started_at?: string | null;
  expires_at?: string | null;
  auto_renew: boolean;
  days_remaining?: number | null;
  is_renewal: boolean;
};

// GET /store/membership — plan for everyone; membership/wallet only for a customer.
export type MembershipView = {
  plan: MembershipPlan;
  membership: CustomerMembership | null;
  is_member: boolean;
  wallet: { balance_coins: number } | null;
  /** A purchase made in the last half hour that is not confirmed yet. */
  pending_purchase?: boolean;
  savings?: { orders: number; member_discount_paise: number } | null;
};

export type WalletLedgerEntry = {
  delta_coins: number;
  reason: CoinReason;
  balance_after: number;
  at: string;
  note?: string | null;
};

// GET /store/wallet
export type WalletView = {
  balance_coins: number;
  member: boolean;
  coin_redeem_value_paise: number;
  effective_redeem_value_paise: number;
  max_redeem_pct_of_order: number;
  ledger: WalletLedgerEntry[];
};

// POST /store/wallet/preview — the exact coin discount checkout will apply (§3).
export type WalletPreview = {
  coin_discount_paise: number;
  coin_discount: number;
  effective_coins: number;
  max_redeemable_coins: number;
  per_coin_paise: number;
};

// The Razorpay block returned by both order and membership checkout (§7, §9).
export type RazorpayBlock = {
  key_id: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
};

// POST /store/membership/checkout
export type MembershipCheckoutResponse = {
  membership: CustomerMembership;
  razorpay: RazorpayBlock;
};

// POST /store/membership/verify (fast-path UX only; the webhook activates).
export type MembershipVerifyResponse = {
  status: 'active' | 'processing';
  membership_id: string;
};

// Guest cart line kept in localStorage (`organikaly.cart`). The merge payload
// uses only { store_product_id, qty } (§5.3.2 / §8); the extra display fields are
// a UX snapshot so the guest drawer/page can render without a server round-trip.
export type GuestCartLine = {
  store_product_id: string;
  qty: number;
  slug: string;
  name: string;
  image: string;
  unit_price_paise: number;
  compare_at_price_paise?: number | null;
  member_unit_price_paise?: number | null;
  sellable_qty: number;
  max_qty_per_order?: number | null;
};

// GET /store/offers: the offers that are live now, for the cart's "add Rs X more" line.
export type PublicOffer = {
  name: string;
  type: 'percent' | 'amount' | 'buy_x_get_y';
  percent_off?: number | null;
  amount_off_paise?: number | null;
  min_order_value_paise?: number | null;
  buy_qty?: number | null;
  get_qty?: number | null;
  applies_to: 'all' | 'category' | 'product';
  category?: string | null;
  ends_at?: string | null;
};
