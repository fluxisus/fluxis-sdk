import { useEffect, useState } from "react";
import { WALLET_CATALOG_FALLBACKS, WALLET_CATALOG_URL } from "./constants.js";
import {
  parseWalletCatalog,
  splitWalletCatalog,
} from "./normalizeWalletCatalog.js";
import type { WalletCatalogApp } from "./types.js";

export interface UseWalletCatalogOptions {
  appsUrl?: string;
}

export interface UseWalletCatalogResult {
  apps: WalletCatalogApp[];
  cefi: WalletCatalogApp[];
  /** Subset of `cefi` that accept a NASPIP token — suitable for "compatible with Fluxis" UI. */
  naspipCefi: WalletCatalogApp[];
  defi: WalletCatalogApp[];
  loading: boolean;
  error: Error | null;
}

const cache = new Map<string, WalletCatalogApp[]>();
const inflight = new Map<string, Promise<WalletCatalogApp[]>>();

async function loadWalletCatalog(url: string): Promise<WalletCatalogApp[]> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch wallet catalog (${response.status} ${response.statusText})`,
    );
  }
  return parseWalletCatalog(await response.json());
}

/**
 * Only the two official v2 catalogs fall back, and only to the unversioned catalog of the
 * same environment. Any other `appsUrl` is loaded as given. When both fail, the v2 error
 * is reported.
 */
async function loadWithFallback(url: string): Promise<WalletCatalogApp[]> {
  const fallbackUrl = WALLET_CATALOG_FALLBACKS.get(url);
  if (!fallbackUrl) return loadWalletCatalog(url);

  let apps: WalletCatalogApp[];
  try {
    apps = await loadWalletCatalog(url);
  } catch (error) {
    try {
      return await loadWalletCatalog(fallbackUrl);
    } catch {
      throw error;
    }
  }
  if (apps.length > 0) return apps;
  try {
    return await loadWalletCatalog(fallbackUrl);
  } catch {
    return apps;
  }
}

async function fetchWalletCatalog(url: string): Promise<WalletCatalogApp[]> {
  const cached = cache.get(url);
  if (cached) return cached;

  const pending = inflight.get(url);
  if (pending) return pending;

  const request = loadWithFallback(url)
    .then((apps) => {
      cache.set(url, apps);
      return apps;
    })
    .finally(() => {
      inflight.delete(url);
    });

  inflight.set(url, request);
  return request;
}

export function clearWalletCatalogCache(url?: string): void {
  if (url) {
    cache.delete(url);
    inflight.delete(url);
    return;
  }
  cache.clear();
  inflight.clear();
}

export function useWalletCatalog({
  appsUrl = WALLET_CATALOG_URL,
}: UseWalletCatalogOptions = {}): UseWalletCatalogResult {
  const [apps, setApps] = useState<WalletCatalogApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchWalletCatalog(appsUrl)
      .then((fetched) => {
        if (!cancelled) setApps(fetched);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setApps([]);
          setError(
            err instanceof Error
              ? err
              : new Error("Failed to load wallet catalog"),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [appsUrl]);

  const { cefi, naspipCefi, defi } = splitWalletCatalog(apps);
  return { apps, cefi, naspipCefi, defi, loading, error };
}
