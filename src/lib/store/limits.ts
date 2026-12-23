// The longest values the server accepts (organikally-backend/app/schemas/store/*.py).
// A longer value is refused with a 422, so the forms stop typing at these lengths
// instead of letting the customer find out after pressing the button.
// Pure on purpose: no imports.

export const LIMITS = {
  name: 100,
  phone: 20,
  addressLine: 200,
  city: 80,
  state: 80,
  pincode: 6, // the server allows 10; every Indian pincode has 6 digits
  addressLabel: 40,
  password: 128,
  couponCode: 40,
  /** Per line, in the cart and at checkout. */
  qty: 1000,
  /** Lines in one request (merge, checkout, coupon check, shipping quote). */
  lines: 100,
  /** Saved addresses per account. */
  savedAddresses: 20,
  /** Unpaid, unexpired orders a customer may hold at once. */
  openUnpaidOrders: 5,
  cancelReason: 300,
  ticketSubject: 160,
  ticketBody: 4000,
  returnNote: 1000,
  feedbackComment: 1000,
} as const;
