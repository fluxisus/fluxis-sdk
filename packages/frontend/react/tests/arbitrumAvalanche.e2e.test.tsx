import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HostedCheckoutWidget } from '../src/hosted/HostedCheckoutWidget.js';
import { clearUniqueAssetsCache } from '../src/hosted/useUniqueAssets.js';
import { clearWalletCatalogCache } from '../src/hosted/useWalletCatalog.js';
import { FluxisProvider } from '../src/theme/FluxisProvider.js';
import type { CheckoutSession } from '../src/types.js';

vi.mock('qrcode.react', () => ({
  QRCodeSVG: ({ value }: { value: string }) => (
    <svg data-testid="qr-code" data-value={value} />
  ),
}));

const CATALOG_URL = 'https://assets.fluxis.us/unique_asset_ids.json';
const CHECKOUT_URL = 'https://checkout.stgfluxis.us/checkout/pay/arb-avax';
const APPS_URL = 'https://assets.fluxis.us/sdk-assets/compatible-apps-stg.json';
const ADDRESS = '0xF94F34d2812388804a1E3405c67C49b3a7eD2b7C';

const NATIVE_STABLES = [
  {
    unique_asset_id: 'narbitrum_t0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    symbol: 'USDC',
    network: 'arbitrum',
    networkName: 'Arbitrum One',
    token: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    explorer: 'https://arbiscan.io/token/0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    logo: 'https://assets.fluxis.us/networks/framed-logos/arbitrum.png',
  },
  {
    unique_asset_id: 'narbitrum_t0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
    symbol: 'USDT',
    network: 'arbitrum',
    networkName: 'Arbitrum One',
    token: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
    explorer: 'https://arbiscan.io/token/0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
    logo: 'https://assets.fluxis.us/networks/framed-logos/arbitrum.png',
  },
  {
    unique_asset_id: 'navalanche_t0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
    symbol: 'USDC',
    network: 'avalanche',
    networkName: 'Avalanche C-Chain',
    token: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
    explorer: 'https://snowtrace.io/token/0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
    logo: 'https://assets.fluxis.us/networks/framed-logos/avalanche.png',
  },
  {
    unique_asset_id: 'navalanche_t0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7',
    symbol: 'USDT',
    network: 'avalanche',
    networkName: 'Avalanche C-Chain',
    token: '0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7',
    explorer: 'https://snowtrace.io/token/0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7',
    logo: 'https://assets.fluxis.us/networks/framed-logos/avalanche.png',
  },
] as const;

const APPS = [
  {
    name: 'metamask',
    display_name: 'Metamask',
    image_url: 'https://assets.fluxis.us/apps/metamask.png',
    website_url: 'https://metamask.io',
    app_store_url: null,
    google_play_url: null,
    deep_link: 'https://metamask.app.link/dapp/[CHECKOUT_HOST_PATH]',
    type: 'DEFI',
  },
];

function selectingSession(): CheckoutSession {
  return {
    id: 'session-e2e-arb-avax',
    amount: '10.00',
    currency: 'USD',
    recipient_address: 'naspip;fluxis.us;test-token',
    expires_at: new Date(Date.now() + 60_000).toISOString(),
    status: 'selecting_asset',
    payment_options: NATIVE_STABLES.map((asset) => ({
      unique_asset_id: asset.unique_asset_id,
      symbol: asset.symbol,
      network: asset.network,
    })),
  };
}

function pendingSession(asset: (typeof NATIVE_STABLES)[number]): CheckoutSession {
  return {
    ...selectingSession(),
    status: 'pending',
    manual_transfer: {
      wallet_address: ADDRESS,
      crypto_amount: '10.00',
      crypto_asset: asset.symbol,
      network: asset.network,
    },
  };
}

describe('live checkout catalog for Arbitrum One and Avalanche C-Chain', () => {
  it('publishes native USDC and USDT with token and network logos', async () => {
    const response = await fetch(CATALOG_URL);
    expect(response.ok).toBe(true);
    const catalog = (await response.json()) as Array<Record<string, unknown>>;

    for (const asset of NATIVE_STABLES) {
      const row = catalog.find((entry) => entry.unique_asset_id === asset.unique_asset_id);
      expect(row).toMatchObject({
        token_symbol: asset.symbol,
        network: asset.network,
        token_address: asset.token,
        decimals: 6,
        network_image_url: asset.logo,
      });
      expect(String(row?.token_image_url)).toMatch(/\/tokens\/usd[ct]\.png$/);

      const logo = await fetch(asset.logo);
      expect(logo.ok).toBe(true);
      expect(logo.headers.get('content-type')).toMatch(/image\//);
    }
  }, 20_000);
});

describe('hosted checkout e2e for Arbitrum One and Avalanche C-Chain', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearUniqueAssetsCache();
    clearWalletCatalogCache();
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const href = String(input);
      if (href.includes('unique_asset_ids')) {
        return originalFetch(input, init);
      }
      if (href.includes('compatible-apps')) {
        return new Response(JSON.stringify(APPS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return originalFetch(input, init);
    });
  });

  afterEach(() => {
    clearUniqueAssetsCache();
    clearWalletCatalogCache();
    vi.unstubAllGlobals();
  });

  it('lets the shopper pick USDC on Avalanche C-Chain from the live catalog', async () => {
    const onSelectAsset = vi.fn().mockResolvedValue(undefined);
    render(
      <FluxisProvider>
        <HostedCheckoutWidget
          session={selectingSession()}
          checkoutUrl={CHECKOUT_URL}
          appsUrl={APPS_URL}
          uniqueAssetsUrl={CATALOG_URL}
          onSelectAsset={onSelectAsset}
        />
      </FluxisProvider>,
    );

    fireEvent.click(await screen.findByText('Transferencia manual'));
    fireEvent.click(await screen.findByRole('button', { name: 'USDC' }));
    expect(await screen.findByRole('button', { name: 'Arbitrum One' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Avalanche C-Chain' }));

    await waitFor(() => {
      expect(onSelectAsset).toHaveBeenCalledWith(
        'navalanche_t0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
      );
    });
  }, 20_000);

  it.each(NATIVE_STABLES)(
    'shows the address QR and $networkName explorer for $symbol',
    async (asset) => {
      render(
        <FluxisProvider>
          <HostedCheckoutWidget
            session={pendingSession(asset)}
            checkoutUrl={CHECKOUT_URL}
            appsUrl={APPS_URL}
            uniqueAssetsUrl={CATALOG_URL}
          />
        </FluxisProvider>,
      );

      fireEvent.click(await screen.findByText('Transferencia manual'));
      expect(await screen.findByText(`${asset.symbol} · ${asset.networkName}`)).toBeInTheDocument();
      expect(
        screen.getAllByTestId('qr-code').some((node) => node.getAttribute('data-value') === ADDRESS),
      ).toBe(true);

      fireEvent.click(screen.getByRole('button', { name: 'Ver dirección del contrato' }));
      expect(screen.getByRole('link', { name: /Ver en el explorador/ })).toHaveAttribute(
        'href',
        asset.explorer,
      );
    },
    20_000,
  );
});
