import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WALLET_CATALOG_STG_URL, WALLET_CATALOG_URL } from '../src/hosted/constants.js';
import { clearWalletCatalogCache, useWalletCatalog } from '../src/hosted/useWalletCatalog.js';
import { COMPATIBLE_APPS_URL } from '../src/utils/constants.js';

const CDN = 'https://assets.fluxis.us/sdk-assets';
const LEGACY = `${CDN}/compatible-apps.json`;
const LEGACY_STG = `${CDN}/compatible-apps-stg.json`;

const BELO = {
  name: 'belo',
  display_name: 'Belo App',
  image_url: 'https://assets.fluxis.us/apps/belo.svg',
  website_url: 'https://belo.app',
  app_store_url: null,
  google_play_url: null,
  deep_link: 'https://api.belo.app/dynamic-link?naspip_token=[NASPIP_TOKEN]',
  type: 'CEFI',
};

const LEMON = {
  name: 'lemon',
  display_name: 'Lemon',
  image_url: 'https://assets.fluxis.us/apps/lemon.png',
  website_url: 'https://lemon.me',
  app_store_url: null,
  google_play_url: null,
  deep_link:
    'https://www.lemon.me/app/cash-out-crypto?network=[NETWORK]&address=[ADDRESS]&currency=[ASSET]&amount=[AMOUNT]&partner=fluxis',
  type: 'CEFI',
  network_map: { polygon: 'POLYGON' },
  supported_transfers: ['polygon:USDT', 'polygon:USDC'],
};

const ok = (body: unknown) => () => ({ ok: true, status: 200, statusText: 'OK', json: async () => body });
const fail = (status: number) => () => ({ ok: false, status, statusText: 'Error', json: async () => ({}) });
const offline = () => {
  throw new TypeError('Failed to fetch');
};
const badJson = () => ({
  ok: true,
  status: 200,
  statusText: 'OK',
  json: async () => {
    throw new SyntaxError('Unexpected token');
  },
});

function serve(routes: Record<string, () => unknown>) {
  const fetchMock = vi.fn(async (url: string) => (routes[url] ?? fail(404))());
  vi.stubGlobal('fetch', fetchMock);
  return () => fetchMock.mock.calls.map(([url]) => url);
}

async function load(appsUrl?: string) {
  const { result } = renderHook(() => useWalletCatalog(appsUrl ? { appsUrl } : {}));
  await waitFor(() => expect(result.current.loading).toBe(false));
  return { ...result.current, names: result.current.apps.map((app) => app.name) };
}

describe('useWalletCatalog versioned catalog', () => {
  beforeEach(() => clearWalletCatalogCache());
  afterEach(() => {
    vi.unstubAllGlobals();
    clearWalletCatalogCache();
  });

  it('points the hosted catalog at v2 and leaves the NASPIP registry on the old file', () => {
    expect(WALLET_CATALOG_URL).toBe(`${CDN}/compatible-apps-v2.json`);
    expect(WALLET_CATALOG_STG_URL).toBe(`${CDN}/compatible-apps-v2-stg.json`);
    expect(COMPATIBLE_APPS_URL).toBe(LEGACY);
  });

  it('loads v2 by default and keeps catalog order', async () => {
    const calls = serve({ [WALLET_CATALOG_URL]: ok([BELO, LEMON]) });
    const catalog = await load();
    expect(catalog.names).toEqual(['belo', 'lemon']);
    expect(catalog.naspipCefi.map((app) => app.name)).toEqual(['belo']);
    expect(calls()).toEqual([WALLET_CATALOG_URL]);
  });

  it.each([
    ['a 404', fail(404)],
    ['a 500', fail(500)],
    ['a network error', offline],
    ['invalid JSON', badJson],
    ['a non-array body', ok({ apps: [] })],
    ['an empty list', ok([])],
  ])('falls back to the old production catalog after %s', async (_label, response) => {
    const calls = serve({ [WALLET_CATALOG_URL]: response, [LEGACY]: ok([BELO]) });
    const catalog = await load();
    expect(catalog.names).toEqual(['belo']);
    expect(catalog.error).toBeNull();
    expect(calls()).toEqual([WALLET_CATALOG_URL, LEGACY]);
  });

  it('falls back within staging only', async () => {
    const calls = serve({ [LEGACY_STG]: ok([BELO]), [LEGACY]: ok([BELO, LEMON]) });
    const catalog = await load(WALLET_CATALOG_STG_URL);
    expect(catalog.names).toEqual(['belo']);
    expect(calls()).toEqual([WALLET_CATALOG_STG_URL, LEGACY_STG]);
  });

  it('reports the v2 error when the fallback also fails', async () => {
    serve({ [WALLET_CATALOG_URL]: fail(503), [LEGACY]: fail(404) });
    const catalog = await load();
    expect(catalog.names).toEqual([]);
    expect(catalog.error?.message).toContain('503');
  });

  it('keeps an empty result when v2 is empty and the fallback fails', async () => {
    serve({ [WALLET_CATALOG_URL]: ok([]) });
    const catalog = await load();
    expect(catalog.names).toEqual([]);
    expect(catalog.error).toBeNull();
  });

  it('never falls back for a custom URL', async () => {
    const custom = 'https://example.com/apps.json';
    const calls = serve({ [LEGACY]: ok([BELO]) });
    const catalog = await load(custom);
    expect(catalog.error?.message).toContain('404');
    expect(calls()).toEqual([custom]);
  });

  it('still loads the old catalog when it is passed explicitly', async () => {
    const calls = serve({ [LEGACY]: ok([BELO]) });
    expect((await load(LEGACY)).names).toEqual(['belo']);
    expect(calls()).toEqual([LEGACY]);
  });

  it('caches the result and shares one request between concurrent hooks', async () => {
    const calls = serve({ [LEGACY]: ok([BELO]) });
    await Promise.all([load(), load()]);
    await load();
    expect(calls()).toEqual([WALLET_CATALOG_URL, LEGACY]);
  });
});
