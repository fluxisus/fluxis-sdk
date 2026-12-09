/**
 * JSON key for the single-use payment link state, on both the public payment link and the
 * checkout session. Nothing else should spell the key out.
 */
export const PAYMENT_LINK_STATUS_FIELD = 'link_status' as const;

/** Values core-api sends on {@link PAYMENT_LINK_STATUS_FIELD}. */
export type PaymentLinkStatus = 'active' | 'paid' | 'unavailable';

/**
 * core-api error code when starting a checkout for a link that already took its one payment.
 * It answers HTTP 409.
 */
export const PAYMENT_LINK_ALREADY_PAID_ERROR = 'PL0007';

/**
 * core-api error code when starting a checkout, or choosing a token, for a link that was
 * deleted or disabled. It answers HTTP 410.
 */
export const PAYMENT_LINK_UNAVAILABLE_ERROR = 'PL0008';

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
 * Session statuses that mean this session already sent a payment. core-api reports
 * `link_status: 'paid'` from the moment that payment is detected, so the shopper who just paid
 * gets both facts at once and must keep seeing their own result.
 */
const OWN_PAYMENT_STATUSES: readonly string[] = ['confirming', 'completed', 'underpaid'];

/**
 * Which terminal screen to show, if any.
 * A start-checkout error wins over `link_status`, because it is the newer fact: the link can
 * have been `active` when the page loaded and paid or disabled before the shopper started.
 * `link_status` does not replace the screen of a session that already sent a payment
 * (`sessionStatus` confirming, completed or underpaid): "ya fue pagado" is for everyone else,
 * and that session has no deposit address left to hide.
 * `active`, a missing field, and any other error leave the checkout on its current screens.
 */
export function resolvePaymentLinkTerminal(input: {
  linkStatus?: string | null;
  errorCode?: string | null;
  sessionStatus?: string | null;
}): PaymentLinkTerminal | null {
  if (input.errorCode === PAYMENT_LINK_ALREADY_PAID_ERROR) return 'paid';
  if (input.errorCode === PAYMENT_LINK_UNAVAILABLE_ERROR) return 'unavailable';
  if (input.linkStatus !== 'paid' && input.linkStatus !== 'unavailable') return null;
  if (typeof input.sessionStatus === 'string' && OWN_PAYMENT_STATUSES.includes(input.sessionStatus)) {
    return null;
  }
  return input.linkStatus;
}
