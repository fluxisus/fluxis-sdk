import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ManualTransferContent } from '../src/components/checkout/ManualTransferContent.js';
import type { ManualTransferData } from '../src/types.js';

vi.mock('qrcode.react', () => ({
  QRCodeSVG: ({ value }: { value: string }) => (
    <svg data-testid="address-qr" data-value={value} />
  ),
}));

const ADDRESS = '0xF94F34d2812388804a1E3405c67C49b3a7eD2b7C';

function transfer(network: string, crypto_asset = 'USDC'): ManualTransferData {
  return {
    wallet_address: ADDRESS,
    crypto_amount: '12.5',
    crypto_asset,
    network,
  };
}

function networkDotColor(label: string): string | undefined {
  const pill = screen.getByText(label).closest('span');
  const dot = pill?.querySelector('span');
  return dot?.style.background;
}

describe('ManualTransferContent', () => {
  it.each([
    ['arbitrum', 'Arbitrum', 'rgb(45, 55, 75)'],
    ['avalanche', 'Avalanche', 'rgb(232, 65, 66)'],
  ] as const)('paints the %s network pill with its brand color and encodes the address QR', (network, label, color) => {
    render(<ManualTransferContent data={transfer(network)} />);

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(networkDotColor(label)).toBe(color);
    expect(screen.getByTestId('address-qr')).toHaveAttribute('data-value', ADDRESS);
  });

  it('keeps USDC and USDT token colors on Avalanche', () => {
    const { rerender } = render(<ManualTransferContent data={transfer('avalanche', 'USDC')} />);
    expect(networkDotColor('USDC')).toBe('rgb(39, 117, 202)');

    rerender(<ManualTransferContent data={transfer('avalanche', 'USDT')} />);
    expect(networkDotColor('USDT')).toBe('rgb(38, 161, 123)');
  });
});
