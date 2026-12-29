/**
 * Wallet catalog (CEFI / DEFI) lives on the CDN, not in this package.
 *
 * Staging: https://assets.fluxis.us/sdk-assets/compatible-apps-v2-stg.json
 * Production: https://assets.fluxis.us/sdk-assets/compatible-apps-v2.json
 *
 * The v2 files may contain transfer deeplink entries (see below). The unversioned files
 * (`compatible-apps.json`, `compatible-apps-stg.json`) are still read by older SDKs, core-api
 * and integrators that only substitute [NASPIP_TOKEN], so transfer deeplink entries belong
 * in v2 only. If a v2 file cannot be loaded or has no usable entries, `useWalletCatalog`
 * falls back to the unversioned file of the same environment.
 *
 * Each entry has `type: "CEFI" | "DEFI"` and a `deep_link` template. The SDK only
 * substitutes these placeholders (leave them unencoded in the JSON):
 *
 *   [NASPIP_TOKEN]        encodeURIComponent(session.recipient_address)
 *   [CHECKOUT_URL]        encodeURIComponent(checkoutUrl)
 *   [CHECKOUT_HOST_PATH]  checkoutUrl without the https:// prefix (MetaMask dapp/ links)
 *
 * Transfer deeplinks (e.g. Lemon) are filled from session.manual_transfer:
 *
 *   [ADDRESS]  manual_transfer.wallet_address
 *   [NETWORK]  the entry's network_map[manual_transfer.network]
 *   [ASSET]    manual_transfer.crypto_asset
 *   [AMOUNT]   manual_transfer.crypto_amount (plain dot-decimal)
 *
 * Such entries need `supported_transfers` (e.g. ["polygon:USDT", "polygon:USDC"], preferred
 * first) and, when they use [NETWORK], `network_map`. They only show on mobile and never in
 * "compatible with Fluxis" UI. Only https `deep_link`s are accepted.
 *
 * The catalog origin must send Access-Control-Allow-Origin for the hosted checkout
 * origins (localhost:5173, checkout.stgfluxis.us, checkout.fluxis.us).
 */
export const WALLET_CATALOG_URL =
  'https://assets.fluxis.us/sdk-assets/compatible-apps-v2.json';

export const WALLET_CATALOG_STG_URL =
  'https://assets.fluxis.us/sdk-assets/compatible-apps-v2-stg.json';

/** Unversioned catalog used when the matching v2 catalog is unavailable. Not public API. */
export const WALLET_CATALOG_FALLBACKS: ReadonlyMap<string, string> = new Map([
  [WALLET_CATALOG_URL, 'https://assets.fluxis.us/sdk-assets/compatible-apps.json'],
  [WALLET_CATALOG_STG_URL, 'https://assets.fluxis.us/sdk-assets/compatible-apps-stg.json'],
]);

/** Payable tokens + networks. Deduped by token_symbol in the hosted manual-transfer flow. */
export const UNIQUE_ASSET_IDS_URL = 'https://assets.fluxis.us/unique_asset_ids.json';
