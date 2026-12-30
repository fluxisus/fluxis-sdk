import { useState } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DefiWalletPanel } from '../src/hosted/DefiWalletPanel.js';
import type { CheckoutPaymentOption, ConnectedWalletInfo, ManualTransferData } from '../src/types.js';
import { isAppSupportedForTransfer } from '../src/hosted/normalizeWalletCatalog.js';
import type { ConnectedWalletBalance, WalletCatalogApp } from '../src/hosted/types.js';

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

function makeCefiApp(name: string, deepLink: string): WalletCatalogApp {
  return {
    name,
    displayName: name,
    imageUrl: `https://example.com/${name}.png`,
    websiteUrl: 'https://example.com',
    appStoreUrl: null,
    googlePlayUrl: null,
    deepLink,
    type: 'CEFI',
  };
}

const beloApp = makeCefiApp('belo', 'https://api.belo.app?naspip_token=[NASPIP_TOKEN]');
const lemonApp: WalletCatalogApp = {
  ...makeCefiApp(
    'lemon',
    'https://www.lemon.me/app/cash-out-crypto?network=[NETWORK]&address=[ADDRESS]&currency=[ASSET]&amount=[AMOUNT]&partner=fluxis',
  ),
  networkMap: { polygon: 'POLYGON' },
  supportedTransfers: ['polygon:USDT', 'polygon:USDC'],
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

describe('CefiLogoStack — NASPIP-only filtering on desktop', () => {
  function renderDesktopWithCefi(cefiApps: WalletCatalogApp[]) {
    return render(
      <DefiWalletPanel
        apps={[]}
        cefiApps={cefiApps}
        naspipToken="naspip;test"
        checkoutUrl="https://checkout.fluxis.us/session-1"
        isMobile={false}
        manualTransfer={manualTransfer}
      />,
    );
  }

  it('shows Belo in the logo stack (NASPIP-compatible)', () => {
    renderDesktopWithCefi([beloApp]);
    const stack = screen.getByTestId('cefi-compatible-apps');
    expect(stack.querySelector('img[src*="belo"]')).toBeTruthy();
  });

  it('does NOT show Lemon in the logo stack (transfer-deeplink-only, not NASPIP)', () => {
    // The transfer is supported, so only the NASPIP filter keeps Lemon out.
    expect(isAppSupportedForTransfer(lemonApp, manualTransfer)).toBe(true);
    renderDesktopWithCefi([lemonApp]);
    // Lemon is filtered out of the logo stack even when it passes transfer filtering
    expect(screen.queryByTestId('cefi-compatible-apps')).toBeNull();
  });

  it('shows Belo but not Lemon when both are present', () => {
    renderDesktopWithCefi([beloApp, lemonApp]);
    const stack = screen.getByTestId('cefi-compatible-apps');
    expect(stack.querySelector('img[src*="belo"]')).toBeTruthy();
    expect(stack.querySelector('img[src*="lemon"]')).toBeNull();
  });
});

describe('transfer deeplink tile on mobile', () => {
  const usdc: CheckoutPaymentOption = { unique_asset_id: 'npolygon_t0xusdc', symbol: 'USDC', network: 'polygon' };
  const usdt: CheckoutPaymentOption = { unique_asset_id: 'npolygon_t0xusdt', symbol: 'USDT', network: 'polygon' };
  const base: CheckoutPaymentOption = { unique_asset_id: 'nbase_t0xusdc', symbol: 'USDC', network: 'base' };
  const lemonUrl = (asset: string) =>
    `https://www.lemon.me/app/cash-out-crypto?network=POLYGON&address=0xabc&currency=${asset}&amount=12.5&partner=fluxis`;
  let assign: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    assign = vi.fn();
    Object.defineProperty(window, 'location', { value: { assign }, writable: true });
  });

  const props = {
    apps: [],
    cefiApps: [beloApp, lemonApp],
    naspipToken: 'naspip;test',
    checkoutUrl: 'https://checkout.fluxis.us/session-1',
    isMobile: true,
  };

  function Host({ onSelect }: { onSelect: (id: string) => Promise<void> }) {
    const [transfer, setTransfer] = useState<ManualTransferData>();
    const options = [usdc, usdt];
    return (
      <DefiWalletPanel
        {...props}
        paymentOptions={options}
        manualTransfer={transfer}
        onSelectAsset={async (id) => {
          await onSelect(id);
          const picked = options.find((o) => o.unique_asset_id === id)!;
          setTransfer({ ...manualTransfer, crypto_asset: picked.symbol });
        }}
      />
    );
  }

  const lemonButton = { name: 'lemon' };
  const openLink = () => screen.findByRole('link', { name: 'Abrir lemon' });

  it('links to the filled URL when the session already has a supported transfer', async () => {
    render(<DefiWalletPanel {...props} manualTransfer={manualTransfer} />);
    fireEvent.click(screen.getByRole('button', lemonButton));
    expect(await openLink()).toHaveAttribute('href', lemonUrl('USDC'));
  });

  it('hides the button for an unsupported transfer or an invalid amount', () => {
    const { rerender } = render(
      <DefiWalletPanel {...props} manualTransfer={{ ...manualTransfer, network: 'base' }} />,
    );
    expect(screen.queryByRole('button', lemonButton)).toBeNull();
    rerender(<DefiWalletPanel {...props} manualTransfer={{ ...manualTransfer, crypto_amount: '12,5' }} />);
    expect(screen.queryByRole('button', lemonButton)).toBeNull();
  });

  it('shows the button without a NASPIP token', async () => {
    render(<DefiWalletPanel {...props} naspipToken={undefined} manualTransfer={manualTransfer} />);
    expect(screen.queryByRole('button', { name: 'belo' })).toBeNull();
    fireEvent.click(screen.getByRole('button', lemonButton));
    expect(await openLink()).toHaveAttribute('href', lemonUrl('USDC'));
  });

  it('hides the button before selection when no payment option is supported', () => {
    render(<DefiWalletPanel {...props} paymentOptions={[base]} onSelectAsset={vi.fn()} />);
    expect(screen.queryByRole('button', lemonButton)).toBeNull();
  });

  it('never shows the button on desktop', () => {
    render(<DefiWalletPanel {...props} isMobile={false} paymentOptions={[usdt]} onSelectAsset={vi.fn()} />);
    expect(screen.queryByText(/lemon/)).toBeNull();
  });

  it('preselects the preferred asset and lets the payer switch', async () => {
    const onSelect = vi.fn().mockResolvedValue(undefined);
    render(<Host onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', lemonButton));
    expect(onSelect).toHaveBeenCalledWith('npolygon_t0xusdt');
    expect(await openLink()).toHaveAttribute('href', lemonUrl('USDT'));
    expect(screen.getByText('Elegí con qué moneda vas a pagar en Polygon')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /USDC/ }));
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Abrir lemon' })).toHaveAttribute('href', lemonUrl('USDC')),
    );
    expect(assign).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('sits in the wallet grid in catalog order, without a separate card', () => {
    const defi = ['metamask', 'trustwallet', 'phantom', 'base'].map(
      (name): WalletCatalogApp => ({ ...makeCefiApp(name, 'https://example.com/?u=[CHECKOUT_URL]'), type: 'DEFI' }),
    );
    render(<DefiWalletPanel {...props} apps={defi} paymentOptions={[usdt]} onSelectAsset={vi.fn()} />);
    const tile = screen.getByRole('button', lemonButton);
    const tiles = within(tile.parentElement!).getAllByRole('button').map((button) => button.textContent);
    expect(tiles).toEqual(['belo', 'lemon', 'metamask', 'trustwallet', 'phantom', 'base', 'Otras wallets']);
    expect(screen.queryByText(/Pagar con lemon/)).toBeNull();
    expect(screen.queryByText(/otra billetera/)).toBeNull();
  });

  it('shows only the amount and mentions the fee of the app', async () => {
    render(<DefiWalletPanel {...props} manualTransfer={manualTransfer} />);
    fireEvent.click(screen.getByRole('button', lemonButton));
    await openLink();
    const option = within(screen.getByRole('radio'));
    expect(option.getByText('12.5')).toBeInTheDocument();
    expect(option.getAllByText('USDC')).toHaveLength(1);
    expect(
      screen.getByText('Te llevamos a la app de lemon con el monto y la dirección ya cargados. No incluye la comisión de lemon.'),
    ).toBeInTheDocument();
  });

  it('lists every supported network in a scrollable list, with labels from the assets data', async () => {
    const multi: WalletCatalogApp = {
      ...lemonApp,
      networkMap: { polygon: 'POLYGON', base: 'BASE' },
      supportedTransfers: ['polygon:USDT', 'polygon:USDC', 'base:USDC'],
    };
    const tron: CheckoutPaymentOption = { unique_asset_id: 'ntron_t0xusdt', symbol: 'USDT', network: 'tron' };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [
          { unique_asset_id: 'npolygon_t0xusdt', token_symbol: 'USDT', network: 'polygon', network_name: 'Polygon PoS' },
        ],
      }),
    );
    try {
      render(
        <DefiWalletPanel
          {...props}
          cefiApps={[multi]}
          assetsUrl="https://example.com/multi-network-assets.json"
          paymentOptions={[base, tron, usdc, usdt]}
          onSelectAsset={vi.fn().mockResolvedValue(undefined)}
        />,
      );
      fireEvent.click(screen.getByRole('button', lemonButton));
      expect(screen.getByText('Elegí la moneda y la red')).toBeInTheDocument();
      const list = screen.getByRole('radiogroup', { name: 'Moneda y red' });
      expect(list.style.overflowY).toBe('auto');
      expect(within(list).queryByRole('button')).toBeNull();
      expect(await within(list).findAllByText('Polygon PoS')).toHaveLength(2);
      expect(within(list).getAllByRole('radio').map((radio) => radio.textContent)).toEqual([
        'USDTPolygon PoS',
        'USDCPolygon PoS',
        'USDCBase',
      ]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('offers only the current asset when it is locked', () => {
    render(
      <DefiWalletPanel {...props} paymentOptions={[usdt, usdc]} manualTransfer={manualTransfer} onSelectAsset={vi.fn()} assetLocked />,
    );
    fireEvent.click(screen.getByRole('button', lemonButton));
    expect(screen.getAllByRole('radio')).toHaveLength(1);
  });

  it('reports a failed selection and retries', async () => {
    const onSelectAsset = vi.fn().mockRejectedValue(new Error('nope'));
    render(<DefiWalletPanel {...props} paymentOptions={[usdt]} onSelectAsset={onSelectAsset} />);
    fireEvent.click(screen.getByRole('button', lemonButton));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Abrir lemon' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onSelectAsset).toHaveBeenCalledTimes(2);
    await screen.findByRole('alert');
  });

  it('does not navigate when a placeholder is left', () => {
    const broken = makeCefiApp('broken', 'https://example.com/?t=[NASPIP_TOKEN]&x=[UNKNOWN]');
    render(<DefiWalletPanel {...props} cefiApps={[broken]} />);
    fireEvent.click(screen.getByRole('button', { name: 'broken' }));
    expect(assign).not.toHaveBeenCalled();
  });
});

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
