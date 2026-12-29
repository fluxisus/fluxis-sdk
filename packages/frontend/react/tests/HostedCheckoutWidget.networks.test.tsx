import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HostedCheckoutWidget } from '../src/hosted/HostedCheckoutWidget.js';
import { clearUniqueAssetsCache } from '../src/hosted/useUniqueAssets.js';
import { clearWalletCatalogCache } from '../src/hosted/useWalletCatalog.js';
import { FluxisProvider } from '../src/theme/FluxisProvider.js';
import type { CheckoutSession } from '../src/types.js';
import { ARB_AVAX_STABLES } from './fixtures/arbitrumAvalancheAssets.js';

vi.mock('qrcode.react', () => ({
  QRCodeSVG: ({ value }: { value: string }) => (
    <svg data-testid="qr-code" data-value={value} />
  ),
}));

const CATALOG_URL = 'https://assets.fluxis.us/unique_asset_ids.json';
const CHECKOUT_URL = 'https://checkout.stgfluxis.us/checkout/pay/arb-avax';
const APPS_URL = 'https://assets.fluxis.us/sdk-assets/compatible-apps-stg.json';
const ADDRESS = '0xF94F34d2812388804a1E3405c67C49b3a7eD2b7C';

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
    id: 'session-arb-avax',
    amount: '10.00',
    currency: 'USD',
    recipient_address: 'naspip;fluxis.us;test-token',
    expires_at: new Date(Date.now() + 60_000).toISOString(),
    status: 'selecting_asset',
    payment_options: ARB_AVAX_STABLES.map((asset) => ({
      unique_asset_id: asset.unique_asset_id,
      symbol: asset.token_symbol,
      network: asset.network,
    })),
  };
}

function pendingSession(asset: (typeof ARB_AVAX_STABLES)[number]): CheckoutSession {
  return {
    ...selectingSession(),
    status: 'pending',
    manual_transfer: {
      wallet_address: ADDRESS,
      crypto_amount: '10.00',
      crypto_asset: asset.token_symbol,
      network: asset.network,
    },
  };
}

describe('HostedCheckoutWidget on Arbitrum One and Avalanche C-Chain', () => {
  beforeEach(() => {
    clearUniqueAssetsCache();
    clearWalletCatalogCache();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        const href = String(url);
        if (href.includes('unique_asset_ids')) {
          return Promise.resolve({ ok: true, json: async () => ARB_AVAX_STABLES });
        }
        return Promise.resolve({ ok: true, json: async () => APPS });
      }),
    );
  });

  afterEach(() => {
    clearUniqueAssetsCache();
    clearWalletCatalogCache();
    vi.unstubAllGlobals();
  });

  it.each(['USDC', 'USDT'] as const)(
    'lets the shopper pick %s on Avalanche C-Chain from a mocked catalog',
    async (symbol) => {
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
      fireEvent.click(await screen.findByRole('button', { name: symbol }));
      expect(await screen.findByRole('button', { name: 'Arbitrum One' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Avalanche C-Chain' }));

      const avalanche = ARB_AVAX_STABLES.find(
        (asset) => asset.token_symbol === symbol && asset.network === 'avalanche',
      );
      await waitFor(() => {
        expect(onSelectAsset).toHaveBeenCalledWith(avalanche!.unique_asset_id);
      });
    },
  );

  it.each(ARB_AVAX_STABLES)(
    'shows the address QR and $network_name explorer for $display_symbol',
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
      expect(await screen.findByText(`${asset.token_symbol} · ${asset.network_name}`)).toBeInTheDocument();
      expect(
        screen.getAllByTestId('qr-code').some((node) => node.getAttribute('data-value') === ADDRESS),
      ).toBe(true);

      fireEvent.click(screen.getByRole('button', { name: 'Ver dirección del contrato' }));
      expect(screen.getByRole('link', { name: /Ver en el explorador/ })).toHaveAttribute(
        'href',
        asset.explorer,
      );
    },
  );
});
