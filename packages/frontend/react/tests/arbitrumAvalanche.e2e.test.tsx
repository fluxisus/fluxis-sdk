import { describe, expect, it } from 'vitest';
import { ARB_AVAX_STABLES } from './fixtures/arbitrumAvalancheAssets.js';

const CATALOG_URL = 'https://assets.fluxis.us/unique_asset_ids.json';

describe('live checkout catalog for Arbitrum One and Avalanche C-Chain', () => {
  it('publishes USDC and USDT (USD₮0 on Arbitrum) with token and network logos', async () => {
    const response = await fetch(CATALOG_URL);
    expect(response.ok).toBe(true);
    const catalog = (await response.json()) as Array<Record<string, unknown>>;

    for (const asset of ARB_AVAX_STABLES) {
      const row = catalog.find((entry) => entry.unique_asset_id === asset.unique_asset_id);
      expect(row).toMatchObject({
        token_symbol: asset.token_symbol,
        network: asset.network,
        token_address: asset.token_address,
        decimals: 6,
        network_image_url: asset.network_image_url,
      });
      expect(String(row?.token_image_url)).toMatch(/\/tokens\/usd[ct]\.png$/);

      const logo = await fetch(asset.network_image_url);
      expect(logo.ok).toBe(true);
      expect(logo.headers.get('content-type')).toMatch(/image\//);
    }
  }, 20_000);
});
