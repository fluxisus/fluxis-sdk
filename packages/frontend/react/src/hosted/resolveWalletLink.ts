const NASPIP_PLACEHOLDER = '[NASPIP_TOKEN]';
const CHECKOUT_URL_PLACEHOLDER = '[CHECKOUT_URL]';
const CHECKOUT_HOST_PATH_PLACEHOLDER = '[CHECKOUT_HOST_PATH]';

/** Placeholders filled from session.manual_transfer. */
const ADDRESS_PLACEHOLDER = '[ADDRESS]';
const NETWORK_PLACEHOLDER = '[NETWORK]';
const ASSET_PLACEHOLDER = '[ASSET]';
const AMOUNT_PLACEHOLDER = '[AMOUNT]';

/** Regexp that matches any transfer-field placeholder. */
const TRANSFER_PLACEHOLDER_RE = /\[(ADDRESS|NETWORK|ASSET|AMOUNT)\]/;

/** Any template placeholder, known or not, left in a link. */
const ANY_PLACEHOLDER_RE = /\[[A-Z][A-Z0-9_]*\]/;

/** Plain dot-decimal amount. Commas are ambiguous, so they are rejected instead of stripped. */
const AMOUNT_RE = /^\d+(\.\d+)?$/;

export function checkoutHostPath(checkoutUrl: string): string {
  return checkoutUrl.replace(/^https?:\/\//i, '');
}

/** True when the template contains any session-field placeholders. */
export function hasTransferPlaceholders(template: string): boolean {
  return typeof template === 'string' && TRANSFER_PLACEHOLDER_RE.test(template);
}

/** True when a resolved link still carries a placeholder. Such a link must not be opened. */
export function hasUnresolvedPlaceholders(link: string): boolean {
  return ANY_PLACEHOLDER_RE.test(link);
}

/** True only for absolute https URLs. */
export function isHttpsLink(link: unknown): link is string {
  if (typeof link !== 'string' || !/^https:\/\//i.test(link)) return false;
  try {
    return new URL(link).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Looks up the wallet's own name for a network, ignoring case. */
export function mapWalletNetwork(
  networkMap: Record<string, string> | undefined,
  network: string | undefined,
): string | undefined {
  if (!networkMap || typeof network !== 'string') return undefined;
  const wanted = network.toLowerCase();
  for (const [key, value] of Object.entries(networkMap)) {
    if (key.toLowerCase() === wanted && typeof value === 'string' && value) return value;
  }
  return undefined;
}

export function isValidTransferAmount(amount: unknown): amount is string {
  return typeof amount === 'string' && AMOUNT_RE.test(amount);
}

/**
 * Session-level transfer context extracted from `manual_transfer`.
 * `networkMap` is the wallet's own network-name translation table (from the catalog entry).
 */
export interface TransferParams {
  /** `manual_transfer.wallet_address`: the deposit address. */
  address: string;
  /**
   * Raw `manual_transfer.network`. `resolveWalletLink` applies `networkMap` itself.
   */
  network: string;
  /** `manual_transfer.crypto_asset`. */
  asset: string;
  /** `manual_transfer.crypto_amount`, plain dot-decimal (e.g. `1234.56`). */
  amount: string;
  /**
   * Per-wallet network-name mapping, taken from `WalletCatalogApp.networkMap`.
   * Example: `{ polygon: 'POLYGON' }`. Keys match regardless of case.
   */
  networkMap?: Record<string, string>;
}

function fill(link: string, placeholder: string, value: string | undefined): string {
  if (typeof value !== 'string' || !value) return link;
  return link.split(placeholder).join(encodeURIComponent(value));
}

/**
 * Fills CDN deep_link templates. Placeholders in the JSON must be left unencoded;
 * this function applies encodeURIComponent where the wallet's URL scheme needs it.
 *
 * Legacy placeholders (all wallets in the existing catalog):
 *   [NASPIP_TOKEN]        encodeURIComponent(session.recipient_address)
 *   [CHECKOUT_URL]        encodeURIComponent(checkoutUrl)
 *   [CHECKOUT_HOST_PATH]  checkoutUrl without the https:// prefix (MetaMask dapp/ links)
 *
 * Session-field placeholders (wallets like Lemon that need individual transfer params):
 *   [ADDRESS]   encodeURIComponent(manual_transfer.wallet_address)
 *   [NETWORK]   encodeURIComponent(networkMap[manual_transfer.network])
 *   [ASSET]     encodeURIComponent(manual_transfer.crypto_asset)
 *   [AMOUNT]    encodeURIComponent(manual_transfer.crypto_amount)
 *
 * A placeholder whose value is missing or invalid (no network mapping, an amount that is not
 * plain dot-decimal) stays in the result. Check `hasUnresolvedPlaceholders` before navigating.
 */
export function resolveWalletLink(
  template: string,
  {
    naspipToken,
    checkoutUrl,
    transfer,
  }: {
    naspipToken?: string;
    checkoutUrl?: string;
    transfer?: TransferParams;
  },
): string {
  let resolved = template;

  if (naspipToken) {
    resolved = resolved.split(NASPIP_PLACEHOLDER).join(encodeURIComponent(naspipToken));
  }

  if (checkoutUrl) {
    resolved = resolved
      .split(CHECKOUT_URL_PLACEHOLDER)
      .join(encodeURIComponent(checkoutUrl));
    resolved = resolved
      .split(CHECKOUT_HOST_PATH_PLACEHOLDER)
      .join(checkoutHostPath(checkoutUrl));
  }

  if (transfer) {
    resolved = fill(resolved, ADDRESS_PLACEHOLDER, transfer.address);
    resolved = fill(resolved, NETWORK_PLACEHOLDER, mapWalletNetwork(transfer.networkMap, transfer.network));
    resolved = fill(resolved, ASSET_PLACEHOLDER, transfer.asset);
    if (isValidTransferAmount(transfer.amount)) {
      resolved = fill(resolved, AMOUNT_PLACEHOLDER, transfer.amount);
    }
  }

  return resolved;
}
