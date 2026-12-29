import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ManualPaymentFlow } from '../src/hosted/ManualPaymentFlow.js';
import { clearUniqueAssetsCache } from '../src/hosted/useUniqueAssets.js';
import type { CheckoutSession } from '../src/types.js';

vi.mock('qrcode.react', () => ({
  QRCodeSVG: ({ value }: { value: string }) => (
    <svg data-testid="pay-qr" data-value={value} />
  ),
}));

const ASSETS_URL = 'https://assets.fluxis.us/unique_asset_ids.json';
const ADDRESS = '0xF94F34d2812388804a1E3405c67C49b3a7eD2b7C';

const CATALOG = [
  {
    unique_asset_id: 'narbitrum_t0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    token_symbol: 'USDC',
    network: 'arbitrum',
    network_name: 'Arbitrum One',
    token_address: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    reference_asset: 'USD',
    reference_country: 'US',
    token_image_url: 'https://assets.fluxis.us/tokens/usdc.png',
    network_image_url: 'https://assets.fluxis.us/networks/framed-logos/arbitrum.png',
  },
  {
    unique_asset_id: 'narbitrum_t0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
    token_symbol: 'USDT',
    network: 'arbitrum',
    network_name: 'Arbitrum One',
    token_address: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
    reference_asset: 'USD',
    reference_country: 'US',
    token_image_url: 'https://assets.fluxis.us/tokens/usdt.png',
    network_image_url: 'https://assets.fluxis.us/networks/framed-logos/arbitrum.png',
  },
  {
    unique_asset_id: 'navalanche_t0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
    token_symbol: 'USDC',
    network: 'avalanche',
    network_name: 'Avalanche C-Chain',
    token_address: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
    reference_asset: 'USD',
    reference_country: 'US',
    token_image_url: 'https://assets.fluxis.us/tokens/usdc.png',
    network_image_url: 'https://assets.fluxis.us/networks/framed-logos/avalanche.png',
  },
  {
    unique_asset_id: 'navalanche_t0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7',
    token_symbol: 'USDT',
    network: 'avalanche',
    network_name: 'Avalanche C-Chain',
    token_address: '0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7',
    reference_asset: 'USD',
    reference_country: 'US',
    token_image_url: 'https://assets.fluxis.us/tokens/usdt.png',
    network_image_url: 'https://assets.fluxis.us/networks/framed-logos/avalanche.png',
  },
];

const selectingSession: CheckoutSession = {
  id: 'session-arb-avax',
  amount: '100.00',
  currency: 'USD',
  expires_at: new Date(Date.now() + 60_000).toISOString(),
  status: 'selecting_asset',
  payment_options: CATALOG.map((asset) => ({
    unique_asset_id: asset.unique_asset_id,
    symbol: asset.token_symbol,
    network: asset.network,
  })),
};

function paidSession(network: 'arbitrum' | 'avalanche', symbol: 'USDC' | 'USDT'): CheckoutSession {
  return {
    ...selectingSession,
    status: 'pending',
    manual_transfer: {
      wallet_address: ADDRESS,
      crypto_amount: '12.5',
      crypto_asset: symbol,
      network,
    },
  };
}

describe('ManualPaymentFlow on Arbitrum One and Avalanche C-Chain', () => {
  beforeEach(() => {
    clearUniqueAssetsCache();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => CATALOG,
      }),
    );
  });

  afterEach(() => {
    clearUniqueAssetsCache();
    vi.unstubAllGlobals();
  });

  it('offers Arbitrum One and Avalanche C-Chain for USDC and USDT', async () => {
    const onSelectAsset = vi.fn().mockResolvedValue(undefined);
    render(
      <ManualPaymentFlow
        session={selectingSession}
        isMobile={false}
        assetsUrl={ASSETS_URL}
        onSelectAsset={onSelectAsset}
      />,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'USDC' }));
    expect(screen.getByRole('button', { name: 'Arbitrum One' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Avalanche C-Chain' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Avalanche C-Chain' }));
    await waitFor(() => {
      expect(onSelectAsset).toHaveBeenCalledWith(
        'navalanche_t0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
      );
    });
  });

  it.each([
    {
      network: 'arbitrum' as const,
      symbol: 'USDC' as const,
      networkName: 'Arbitrum One',
      token: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
      explorer: 'https://arbiscan.io/token/0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    },
    {
      network: 'arbitrum' as const,
      symbol: 'USDT' as const,
      networkName: 'Arbitrum One',
      token: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
      explorer: 'https://arbiscan.io/token/0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
    },
    {
      network: 'avalanche' as const,
      symbol: 'USDC' as const,
      networkName: 'Avalanche C-Chain',
      token: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
      explorer: 'https://snowtrace.io/token/0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
    },
    {
      network: 'avalanche' as const,
      symbol: 'USDT' as const,
      networkName: 'Avalanche C-Chain',
      token: '0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7',
      explorer: 'https://snowtrace.io/token/0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7',
    },
  ])('shows QR, token address, and explorer for $symbol on $networkName', async (row) => {
    render(
      <ManualPaymentFlow
        session={paidSession(row.network, row.symbol)}
        isMobile={false}
        assetsUrl={ASSETS_URL}
      />,
    );

    expect(await screen.findByText('Monto a pagar')).toBeInTheDocument();
    expect(screen.getByText(`${row.symbol} · ${row.networkName}`)).toBeInTheDocument();
    expect(screen.getByTestId('pay-qr')).toHaveAttribute('data-value', ADDRESS);

    fireEvent.click(screen.getByRole('button', { name: 'Ver dirección del contrato' }));
    expect(screen.getByText(row.token.slice(0, 8))).toBeInTheDocument();
    expect(screen.getByText(row.token.slice(-8))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ver en el explorador/ })).toHaveAttribute(
      'href',
      row.explorer,
    );
  });
});
