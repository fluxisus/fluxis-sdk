import type { CheckoutPaymentOption, CompatibleApp, ManualTransferData } from '../types.js';
import type { WalletCatalogApp, WalletCatalogAppRaw, WalletKind } from './types.js';
import {
  hasTransferPlaceholders,
  hasUnresolvedPlaceholders,
  isHttpsLink,
  mapWalletNetwork,
  resolveWalletLink,
} from './resolveWalletLink.js';

const WALLET_KINDS = new Set<WalletKind>(['CEFI', 'DEFI']);

export function isWalletKind(value: unknown): value is WalletKind {
  return value === 'CEFI' || value === 'DEFI';
}

function isFilledString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isNetworkMap(value: unknown): value is Record<string, string> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every(isFilledString)
  );
}

function isTransferList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isFilledString);
}

export function normalizeWalletCatalogApp(raw: WalletCatalogAppRaw): WalletCatalogApp | null {
  if (!raw?.name || !isWalletKind(raw.type) || !isHttpsLink(raw.deep_link)) return null;

  const app: WalletCatalogApp = {
    name: raw.name,
    displayName: raw.display_name,
    imageUrl: raw.image_url,
    websiteUrl: raw.website_url,
    appStoreUrl: raw.app_store_url,
    googlePlayUrl: raw.google_play_url,
    deepLink: raw.deep_link,
    type: raw.type,
  };

  // Malformed fields are dropped, which hides any app that needs them.
  if (isNetworkMap(raw.network_map)) {
    app.networkMap = raw.network_map;
  }
  if (isTransferList(raw.supported_transfers)) {
    app.supportedTransfers = raw.supported_transfers;
  }

  return app;
}

export function parseWalletCatalog(raw: unknown): WalletCatalogApp[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => normalizeWalletCatalogApp(entry as WalletCatalogAppRaw))
    .filter((app): app is WalletCatalogApp => app !== null);
}

/**
 * Returns `true` when this app understands the **NASPIP payment token** format.
 *
 * A NASPIP-compatible app:
 * - Uses `[NASPIP_TOKEN]` in its deeplink template (e.g. Belo)
 * - Can be shown in "compatible with Fluxis" UI: the desktop logo stack, QR helper text,
 *   compatible-apps listings, and marquees
 * - Works with `PayWithAppButton`, `CompatibleApps`, and similar NASPIP-first components
 *
 * A non-NASPIP app (e.g. Lemon) uses transfer-field placeholders (`[ADDRESS]`, `[NETWORK]`,
 * `[ASSET]`, `[AMOUNT]`) instead. It MUST only appear as a mobile deeplink tile and must
 * NOT appear in NASPIP-branded "compatible with Fluxis" UI.
 *
 * The predicate is derived from the template so it stays in sync automatically as entries
 * change — no separate flag needed.
 */
export function isNaspipCompatible(app: WalletCatalogApp): boolean {
  return app.deepLink.includes('[NASPIP_TOKEN]') && !hasTransferPlaceholders(app.deepLink);
}

export function splitWalletCatalog(apps: WalletCatalogApp[]): {
  cefi: WalletCatalogApp[];
  /** CEFI apps that accept a NASPIP token — the "compatible with Fluxis" set. */
  naspipCefi: WalletCatalogApp[];
  defi: WalletCatalogApp[];
} {
  const cefi = apps.filter((app) => app.type === 'CEFI');
  return {
    cefi,
    naspipCefi: cefi.filter(isNaspipCompatible),
    defi: apps.filter((app) => app.type === 'DEFI'),
  };
}

/**
 * Returns `true` when this catalog entry requires a `manual_transfer` to build its deeplink.
 * Entries that only use `[NASPIP_TOKEN]`, `[CHECKOUT_URL]`, or `[CHECKOUT_HOST_PATH]` are
 * always shown and return `false`.
 */
export function isTransferRequired(app: WalletCatalogApp): boolean {
  return hasTransferPlaceholders(app.deepLink);
}

/**
 * Returns `true` when `app` should be shown for the current session state.
 *
 * Rules:
 * - Apps that do NOT use transfer placeholders are always shown.
 * - Apps that DO use transfer placeholders are hidden when:
 *     a) no `manual_transfer` is present (session hasn't resolved an asset yet), or
 *     b) `supported_transfers` does not list the session's `network:asset` (case-insensitive), or
 *     c) the template uses `[NETWORK]` and `network_map` has no entry for that network.
 */
export function isAppSupportedForTransfer(
  app: WalletCatalogApp,
  transfer: ManualTransferData | undefined,
): boolean {
  if (!isTransferRequired(app)) return true;
  if (!transfer) return false;
  return findSupportedTransfer(app, transfer.network, transfer.crypto_asset) !== undefined;
}

/** The `network:asset` entry of `supportedTransfers` matching this pair, ignoring case. */
function findSupportedTransfer(
  app: WalletCatalogApp,
  network: string | undefined,
  asset: string | undefined,
): string | undefined {
  if (typeof network !== 'string' || typeof asset !== 'string') return undefined;
  if (!Array.isArray(app.supportedTransfers)) return undefined;
  if (app.deepLink.includes('[NETWORK]') && !mapWalletNetwork(app.networkMap, network)) {
    return undefined;
  }
  const key = `${network}:${asset}`.toLowerCase();
  return app.supportedTransfers.find(
    (entry) => typeof entry === 'string' && entry.toLowerCase() === key,
  );
}

/**
 * Payment options this app can pay with, in the order of `supportedTransfers`.
 * The first one is the pair picked when the payer taps the app before choosing an asset.
 */
export function supportedPaymentOptions(
  app: WalletCatalogApp,
  options: CheckoutPaymentOption[] | undefined,
): CheckoutPaymentOption[] {
  if (!isTransferRequired(app) || !options?.length || !Array.isArray(app.supportedTransfers)) {
    return [];
  }
  const picked: CheckoutPaymentOption[] = [];
  for (const entry of app.supportedTransfers) {
    const match = options.find(
      (option) => findSupportedTransfer(app, option.network, option.symbol) === entry,
    );
    if (match && !picked.includes(match)) picked.push(match);
  }
  return picked;
}

/** The link to open for this app, or `undefined` when it cannot be filled completely. */
export function buildWalletLink(
  app: WalletCatalogApp,
  {
    naspipToken,
    checkoutUrl,
    transfer,
  }: { naspipToken?: string; checkoutUrl?: string; transfer?: ManualTransferData },
): string | undefined {
  const needsTransfer = isTransferRequired(app);
  if (needsTransfer && !isAppSupportedForTransfer(app, transfer)) return undefined;

  const link = resolveWalletLink(app.deepLink, {
    naspipToken,
    checkoutUrl: needsTransfer ? checkoutUrl : undefined,
    transfer:
      needsTransfer && transfer
        ? {
            address: transfer.wallet_address,
            network: transfer.network,
            // The catalog's spelling, so the wallet always gets the same value.
            asset: findSupportedTransfer(app, transfer.network, transfer.crypto_asset)!.split(':')[1] ?? transfer.crypto_asset,
            amount: transfer.crypto_amount,
            networkMap: app.networkMap,
          }
        : undefined,
  });

  return hasUnresolvedPlaceholders(link) || !isHttpsLink(link) ? undefined : link;
}

/** Shape expected by existing CompatibleAppsStack / PayWithAppButton. */
export function toCompatibleApp(app: WalletCatalogApp): CompatibleApp {
  return {
    name: app.name,
    displayName: app.displayName,
    imageUrl: app.imageUrl,
    websiteUrl: app.websiteUrl,
    appStoreUrl: app.appStoreUrl,
    googlePlayUrl: app.googlePlayUrl,
    deepLink: app.deepLink,
  };
}

export { WALLET_KINDS };
