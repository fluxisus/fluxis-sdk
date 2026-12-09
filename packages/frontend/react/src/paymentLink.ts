/**
 * JSON key for the single-use payment link state, on both the public payment link and the
 * checkout session. core-api is still settling the name. Change this constant to follow a rename.
 * Nothing else should spell the key out.
 */
export const PAYMENT_LINK_STATUS_FIELD = 'link_status' as const;

/** Values core-api sends on {@link PAYMENT_LINK_STATUS_FIELD}. */
export type PaymentLinkStatus = 'active' | 'paid' | 'unavailable';

/**
 * Domain error when starting a checkout for a link that already took its one payment.
 * core-api answers HTTP 409.
 */
export const PAYMENT_LINK_ALREADY_PAID_ERROR = 'payment_link_already_paid';

/** Domain error when starting a checkout for a link that was deleted or disabled. */
export const PAYMENT_LINK_UNAVAILABLE_ERROR = 'payment_link_unavailable';

export type PaymentLinkTerminal = 'paid' | 'unavailable';

const PAYMENT_LINK_STATUSES: readonly PaymentLinkStatus[] = ['active', 'paid', 'unavailable'];

function isPaymentLinkStatus(value: unknown): value is PaymentLinkStatus {
  return typeof value === 'string' && (PAYMENT_LINK_STATUSES as readonly string[]).includes(value);
}

/**
 * Reads {@link PAYMENT_LINK_STATUS_FIELD} off a public payment link or session payload.
 * Unknown values are ignored so a new status does not get mistaken for a terminal one.
 */
export function readPaymentLinkStatus(
  source: Partial<Record<typeof PAYMENT_LINK_STATUS_FIELD, unknown>> | null | undefined,
): PaymentLinkStatus | undefined {
  if (!source) return undefined;
  const value = source[PAYMENT_LINK_STATUS_FIELD];
  return isPaymentLinkStatus(value) ? value : undefined;
}

/**
 * Which terminal screen to show, if any.
 * A start-checkout error wins over `link_status`, because it is the newer fact: the link can
 * have been `active` when the page loaded and paid or disabled before the shopper started.
 * `active`, a missing field, and any other error leave the checkout on its current screens.
 */
export function resolvePaymentLinkTerminal(input: {
  linkStatus?: string | null;
  errorCode?: string | null;
}): PaymentLinkTerminal | null {
  if (input.errorCode === PAYMENT_LINK_ALREADY_PAID_ERROR) return 'paid';
  if (input.errorCode === PAYMENT_LINK_UNAVAILABLE_ERROR) return 'unavailable';
  if (input.linkStatus === 'paid' || input.linkStatus === 'unavailable') return input.linkStatus;
  return null;
}
