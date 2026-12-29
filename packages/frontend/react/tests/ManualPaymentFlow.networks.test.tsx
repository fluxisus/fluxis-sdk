import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ManualPaymentFlow } from '../src/hosted/ManualPaymentFlow.js';
import { clearUniqueAssetsCache } from '../src/hosted/useUniqueAssets.js';
import type { CheckoutSession } from '../src/types.js';
import { ARB_AVAX_STABLES } from './fixtures/arbitrumAvalancheAssets.js';

vi.mock('qrcode.react', () => ({
  QRCodeSVG: ({ value }: { value: string }) => (
    <svg data-testid="pay-qr" data-value={value} />
  ),
}));

const ASSETS_URL = 'https://assets.fluxis.us/unique_asset_ids.json';
const ADDRESS = '0xF94F34d2812388804a1E3405c67C49b3a7eD2b7C';

const selectingSession: CheckoutSession = {
  id: 'session-arb-avax',
  amount: '100.00',
  currency: 'USD',
  expires_at: new Date(Date.now() + 60_000).toISOString(),
  status: 'selecting_asset',
  payment_options: ARB_AVAX_STABLES.map((asset) => ({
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
        json: async () => ARB_AVAX_STABLES,
      }),
    );
  });

  afterEach(() => {
    clearUniqueAssetsCache();
    vi.unstubAllGlobals();
  });

  it.each(['USDC', 'USDT'] as const)(
    'offers Arbitrum One and Avalanche C-Chain for %s',
    async (symbol) => {
      const onSelectAsset = vi.fn().mockResolvedValue(undefined);
      render(
        <ManualPaymentFlow
          session={selectingSession}
          isMobile={false}
          assetsUrl={ASSETS_URL}
          onSelectAsset={onSelectAsset}
        />,
      );

      fireEvent.click(await screen.findByRole('button', { name: symbol }));
      expect(screen.getByRole('button', { name: 'Arbitrum One' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Avalanche C-Chain' })).toBeInTheDocument();

      const avalanche = ARB_AVAX_STABLES.find(
        (asset) => asset.token_symbol === symbol && asset.network === 'avalanche',
      );
      fireEvent.click(screen.getByRole('button', { name: 'Avalanche C-Chain' }));
      await waitFor(() => {
        expect(onSelectAsset).toHaveBeenCalledWith(avalanche!.unique_asset_id);
      });
    },
  );

  it.each(ARB_AVAX_STABLES)(
    'shows QR, token address, and explorer for $display_symbol on $network_name',
    async (row) => {
      render(
        <ManualPaymentFlow
          session={paidSession(row.network, row.token_symbol)}
          isMobile={false}
          assetsUrl={ASSETS_URL}
        />,
      );

      expect(await screen.findByText('Monto a pagar')).toBeInTheDocument();
      expect(screen.getByText(`${row.token_symbol} · ${row.network_name}`)).toBeInTheDocument();
      expect(screen.getByTestId('pay-qr')).toHaveAttribute('data-value', ADDRESS);

      fireEvent.click(screen.getByRole('button', { name: 'Ver dirección del contrato' }));
      expect(screen.getByText(row.token_address.slice(0, 8))).toBeInTheDocument();
      expect(screen.getByText(row.token_address.slice(-8))).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Ver en el explorador/ })).toHaveAttribute(
        'href',
        row.explorer,
      );
    },
  );
});
