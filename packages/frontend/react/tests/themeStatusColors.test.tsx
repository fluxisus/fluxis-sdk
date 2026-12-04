import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AddressQrCode } from '../src/components/checkout/AddressQrCode.js';
import { FluxisProvider } from '../src/theme/FluxisProvider.js';
import { scaledRadius, tint } from '../src/theme/css.js';
import { defaultTheme, mergeTheme, themeToCssVariables } from '../src/theme/theme.js';

function providerVariables(theme?: Parameters<typeof FluxisProvider>[0]['theme']) {
  const { container } = render(
    <FluxisProvider theme={theme}>
      <span>child</span>
    </FluxisProvider>,
  );
  return (container.firstChild as HTMLElement).style;
}

describe('status colors of the theme', () => {
  it('emits no status variable for the default theme', () => {
    const variables = themeToCssVariables(mergeTheme()) as Record<string, string>;

    expect(Object.keys(variables)).toHaveLength(Object.keys(defaultTheme).length);
    expect(variables).not.toHaveProperty('--fluxis-color-success');
    expect(variables).not.toHaveProperty('--fluxis-color-on-success');
    expect(variables).not.toHaveProperty('--fluxis-color-warning');
    expect(variables).not.toHaveProperty('--fluxis-color-danger');
  });

  it('emits the status colors a theme sets', () => {
    const style = providerVariables({
      colorSuccess: '#ff5500',
      colorOnSuccess: '#101828',
      colorWarning: '#ffd400',
      colorDanger: '#fca5a5',
    });

    expect(style.getPropertyValue('--fluxis-color-success')).toBe('#ff5500');
    expect(style.getPropertyValue('--fluxis-color-on-success')).toBe('#101828');
    expect(style.getPropertyValue('--fluxis-color-warning')).toBe('#ffd400');
    expect(style.getPropertyValue('--fluxis-color-danger')).toBe('#fca5a5');
  });

  it('leaves the others unset when a theme sets one', () => {
    const style = providerVariables({ colorDanger: '#fca5a5' });

    expect(style.getPropertyValue('--fluxis-color-danger')).toBe('#fca5a5');
    expect(style.getPropertyValue('--fluxis-color-success')).toBe('');
  });
});

describe('theme helpers', () => {
  it('tints a theme variable without resolving it', () => {
    expect(tint('var(--fluxis-color-primary, #2563eb)', 8)).toBe(
      'color-mix(in srgb, var(--fluxis-color-primary, #2563eb) 8%, transparent)',
    );
  });

  it('scales a corner from the theme radius', () => {
    expect(scaledRadius(2, 3)).toBe('calc(var(--fluxis-radius, 0.75rem) * 2 / 3)');
  });
});

describe('AddressQrCode', () => {
  const ADDRESS = '0x65d31D030b91f2cA3660a50F31041FE5F410C3ab';

  function qrViewBox(theme?: Parameters<typeof FluxisProvider>[0]['theme']) {
    const { container } = render(
      <FluxisProvider theme={theme}>
        <AddressQrCode value={ADDRESS} size={100} />
      </FluxisProvider>,
    );
    const svg = container.querySelector('svg');
    return { svg, modules: Number(svg?.getAttribute('viewBox')?.split(' ')[2]) };
  }

  it('draws no margin on a background that is the QR background', () => {
    const plain = qrViewBox();
    const sameInShortHex = qrViewBox({ colorBg: '#FFF' });

    expect(sameInShortHex.modules).toBe(plain.modules);
  });

  it('adds the quiet zone on a background of another color', () => {
    const plain = qrViewBox();
    const dark = qrViewBox({ colorBg: '#101828' });

    // Two modules on each side.
    expect(dark.modules).toBe(plain.modules + 4);
  });

  it('takes its colors from the theme', () => {
    const { svg } = qrViewBox({ qrFg: '#111111', qrBg: '#eeeeee' });

    expect(svg?.querySelector('path[fill="#eeeeee"]')).not.toBeNull();
    expect(svg?.querySelector('path[fill="#111111"]')).not.toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
