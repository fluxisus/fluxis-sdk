import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DefiWalletPanel } from '../src/hosted/DefiWalletPanel.js';
import type { CheckoutPaymentOption, ConnectedWalletInfo } from '../src/types.js';
import type { ConnectedWalletBalance } from '../src/hosted/types.js';

const connectedWallet: ConnectedWalletInfo = { address: '0xF94F34d2812388804a1E3405c67C49b3a7eD2b7C', label: 'MetaMask' };

const paymentOptions: CheckoutPaymentOption[] = [
  { unique_asset_id: 'npolygon_t0xusdc', symbol: 'USDC', network: 'polygon' },
];

const manualTransfer = {
  wallet_address: '0xabc',
  crypto_amount: '12.5',
  crypto_asset: 'USDC',
  network: 'polygon',
};

function renderPanel(
  walletBalances?: ConnectedWalletBalance[],
  onPayWithWallet = vi.fn(),
  extra: Partial<Parameters<typeof DefiWalletPanel>[0]> = {},
) {
  return render(
    <DefiWalletPanel
      apps={[]}
      checkoutUrl="https://checkout.fluxis.us/session-1"
      isMobile={false}
      connectedWallet={connectedWallet}
      paymentOptions={paymentOptions}
      manualTransfer={manualTransfer}
      walletBalances={walletBalances}
      onPayWithWallet={onPayWithWallet}
      {...extra}
    />,
  );
}

describe('ConnectedWalletPanel (via DefiWalletPanel)', () => {
  it('enables the pay button when the balance covers the transfer amount', () => {
    renderPanel([{ uniqueAssetId: 'npolygon_t0xusdc', balance: '20.00' }]);

    const button = screen.getByRole('button', { name: /Pagar 12.5 USDC/ });
    expect(button).toBeEnabled();
    expect(screen.queryByText('Balance insuficiente')).not.toBeInTheDocument();
  });

  it('disables the pay button and shows a message when the balance is too low', () => {
    renderPanel([{ uniqueAssetId: 'npolygon_t0xusdc', balance: '5.00' }]);

    const button = screen.getByRole('button', { name: /Pagar 12.5 USDC/ });
    expect(button).toBeDisabled();
    expect(screen.getByText('Balance insuficiente')).toBeInTheDocument();
  });

  it('does not block payment when no balance data is available for the asset', () => {
    renderPanel(undefined);

    const button = screen.getByRole('button', { name: /Pagar 12.5 USDC/ });
    expect(button).toBeEnabled();
    expect(screen.queryByText('Balance insuficiente')).not.toBeInTheDocument();
  });

  describe('with a wallet that holds another payment option', () => {
    const twoOptions: CheckoutPaymentOption[] = [
      ...paymentOptions,
      { unique_asset_id: 'npolygon_t0xusdt', symbol: 'USDT', network: 'polygon' },
    ];
    const usdtBalance: ConnectedWalletBalance[] = [{ uniqueAssetId: 'npolygon_t0xusdt', balance: '50.00' }];

    it('asks the host to switch to that asset', () => {
      const onSelectAsset = vi.fn().mockResolvedValue(undefined);
      renderPanel(usdtBalance, vi.fn(), { paymentOptions: twoOptions, onSelectAsset });

      expect(onSelectAsset).toHaveBeenCalledWith('npolygon_t0xusdt');
    });

    it('keeps the asset of a locked session and says why', () => {
      const onSelectAsset = vi.fn().mockResolvedValue(undefined);
      renderPanel(usdtBalance, vi.fn(), { paymentOptions: twoOptions, onSelectAsset, assetLocked: true });

      expect(onSelectAsset).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: /Pagar 12.5 USDC/ })).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('no se puede cambiar de token');
    });
  });

  it('replaces the pay button with the tx hash and an explorer link once a transaction was sent', () => {
    renderPanel(undefined, vi.fn(), {
      lastTxHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcd',
    });

    expect(screen.queryByRole('button', { name: /Pagar 12.5 USDC/ })).not.toBeInTheDocument();
    expect(screen.getByText('Transacción enviada')).toBeInTheDocument();

    const link = screen.getByRole('link', { name: /Ver en el explorador/ });
    expect(link).toHaveAttribute(
      'href',
      'https://polygonscan.com/tx/0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcd',
    );
  });

  it.each([
    ['arbitrum', 'https://arbiscan.io/tx/'],
    ['avalanche', 'https://snowtrace.io/tx/'],
  ] as const)('links the sent %s transaction to its explorer', (network, prefix) => {
    const txHash = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcd';
    renderPanel(undefined, vi.fn(), {
      lastTxHash: txHash,
      paymentOptions: [{ unique_asset_id: `n${network}_t0xusdc`, symbol: 'USDC', network }],
      manualTransfer: { ...manualTransfer, network },
    });

    expect(screen.getByRole('link', { name: /Ver en el explorador/ })).toHaveAttribute(
      'href',
      `${prefix}${txHash}`,
    );
  });
});
