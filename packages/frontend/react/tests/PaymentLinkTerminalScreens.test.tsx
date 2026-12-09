import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PaymentLinkPaidScreen,
  PaymentLinkUnavailableScreen,
} from '../src/components/checkout/StatusScreens.js';
import { HostedCheckoutWidget } from '../src/hosted/HostedCheckoutWidget.js';
import { clearWalletCatalogCache } from '../src/hosted/useWalletCatalog.js';
import {
  PAYMENT_LINK_ALREADY_PAID_ERROR,
  PAYMENT_LINK_STATUS_FIELD,
  PAYMENT_LINK_UNAVAILABLE_ERROR,
  readPaymentLinkStatus,
  resolvePaymentLinkTerminal,
} from '../src/paymentLink.js';
import type { CheckoutSession } from '../src/types.js';

const CHECKOUT_URL = 'https://checkout.stgfluxis.us/checkout/pay/abc';
const RETURN_URL = 'https://example.com/order/1';
const BODY = 'Si tenés dudas, contactá al comercio.';
const PAID_TITLE = 'Este link ya fue pagado';
const UNAVAILABLE_TITLE = 'Este link ya no está disponible';

function aSession(overrides: Partial<CheckoutSession> = {}): CheckoutSession {
  return {
    id: 'session-link',
    amount: '100.00',
    currency: 'ARS',
    expires_at: new Date(Date.now() + 60_000).toISOString(),
    status: 'pending',
    return_url: RETURN_URL,
    ...overrides,
  };
}

async function advanceSeconds(n: number) {
  for (let i = 0; i < n; i++) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
  }
}

describe('payment link field and error contract', () => {
  it('keeps the JSON field name in one constant', () => {
    expect(PAYMENT_LINK_STATUS_FIELD).toBe('link_status');
    expect(readPaymentLinkStatus({ [PAYMENT_LINK_STATUS_FIELD]: 'paid' })).toBe('paid');
    expect(readPaymentLinkStatus({ [PAYMENT_LINK_STATUS_FIELD]: 'unavailable' })).toBe('unavailable');
    expect(readPaymentLinkStatus({ [PAYMENT_LINK_STATUS_FIELD]: 'active' })).toBe('active');
    expect(readPaymentLinkStatus({ [PAYMENT_LINK_STATUS_FIELD]: 'deleted' })).toBeUndefined();
    expect(readPaymentLinkStatus(undefined)).toBeUndefined();
  });

  it('maps link_status and start errors onto the two terminal screens', () => {
    expect(PAYMENT_LINK_ALREADY_PAID_ERROR).toBe('payment_link_already_paid');
    expect(PAYMENT_LINK_UNAVAILABLE_ERROR).toBe('payment_link_unavailable');

    expect(resolvePaymentLinkTerminal({ linkStatus: 'paid' })).toBe('paid');
    expect(resolvePaymentLinkTerminal({ linkStatus: 'unavailable' })).toBe('unavailable');
    expect(resolvePaymentLinkTerminal({ linkStatus: 'active' })).toBeNull();
    expect(resolvePaymentLinkTerminal({})).toBeNull();
    expect(resolvePaymentLinkTerminal({ errorCode: 'select_asset_failed' })).toBeNull();

    expect(resolvePaymentLinkTerminal({ errorCode: PAYMENT_LINK_ALREADY_PAID_ERROR })).toBe('paid');
    expect(resolvePaymentLinkTerminal({ errorCode: PAYMENT_LINK_UNAVAILABLE_ERROR })).toBe('unavailable');
    // The start error is newer than the status the page loaded with.
    expect(
      resolvePaymentLinkTerminal({
        linkStatus: 'active',
        errorCode: PAYMENT_LINK_ALREADY_PAID_ERROR,
      }),
    ).toBe('paid');
    expect(
      resolvePaymentLinkTerminal({
        linkStatus: 'paid',
        errorCode: PAYMENT_LINK_UNAVAILABLE_ERROR,
      }),
    ).toBe('unavailable');
  });

  it.each(['confirming', 'completed', 'underpaid'])(
    'leaves a session that already sent a payment (%s) on its own screen',
    (sessionStatus) => {
      expect(resolvePaymentLinkTerminal({ linkStatus: 'paid', sessionStatus })).toBeNull();
      expect(resolvePaymentLinkTerminal({ linkStatus: 'unavailable', sessionStatus })).toBeNull();
    },
  );

  it.each(['pending', 'selecting_asset', 'expired'])(
    'closes the link for a session with no payment of its own (%s)',
    (sessionStatus) => {
      expect(resolvePaymentLinkTerminal({ linkStatus: 'paid', sessionStatus })).toBe('paid');
      expect(resolvePaymentLinkTerminal({ linkStatus: 'unavailable', sessionStatus })).toBe('unavailable');
    },
  );

  it('lets a start error replace the screen of a session that already paid', () => {
    expect(
      resolvePaymentLinkTerminal({
        errorCode: PAYMENT_LINK_ALREADY_PAID_ERROR,
        sessionStatus: 'completed',
      }),
    ).toBe('paid');
  });
});

describe.each([
  {
    name: 'PaymentLinkPaidScreen',
    title: PAID_TITLE,
    otherTitle: UNAVAILABLE_TITLE,
    Screen: PaymentLinkPaidScreen,
  },
  {
    name: 'PaymentLinkUnavailableScreen',
    title: UNAVAILABLE_TITLE,
    otherTitle: PAID_TITLE,
    Screen: PaymentLinkUnavailableScreen,
  },
])('$name', ({ title, otherTitle, Screen }) => {
  const originalLocation = window.location;

  beforeEach(() => {
    vi.useFakeTimers();
    Reflect.deleteProperty(window, 'location');
    (window as unknown as { location: { href: string } }).location = { href: '' };
  });

  afterEach(() => {
    vi.useRealTimers();
    (window as unknown as { location: Location }).location = originalLocation;
  });

  it('shows the agreed copy and does not look like a completed or expired payment', () => {
    render(<Screen returnUrl={RETURN_URL} />);

    expect(screen.getByText(title)).toBeInTheDocument();
    expect(screen.getByText(BODY)).toBeInTheDocument();
    expect(screen.queryByText(otherTitle)).not.toBeInTheDocument();
    expect(screen.queryByText('¡Pago completado!')).not.toBeInTheDocument();
    expect(screen.queryByText('Pago vencido')).not.toBeInTheDocument();
  });

  it('links back to the merchant and does not redirect on its own', async () => {
    render(<Screen returnUrl={RETURN_URL} />);

    expect(screen.getByRole('link', { name: 'Volver al comercio' })).toHaveAttribute('href', RETURN_URL);

    await advanceSeconds(20);

    expect(window.location.href).toBe('');
    expect(screen.getByRole('link', { name: 'Volver al comercio' })).toBeInTheDocument();
  });

  it('does not encode an already encoded return URL a second time', () => {
    const encoded = 'https://example.com/order/1?name=Jos%C3%A9%20P%C3%A9rez&next=https%3A%2F%2Fexample.com%2Fok';
    render(<Screen returnUrl={encoded} />);

    expect(screen.getByRole('link', { name: 'Volver al comercio' })).toHaveAttribute('href', encoded);
  });

  it('omits the return link when there is no return URL', async () => {
    render(<Screen />);

    expect(screen.queryByRole('link', { name: 'Volver al comercio' })).not.toBeInTheDocument();

    await advanceSeconds(20);

    expect(window.location.href).toBe('');
  });

  it('treats an empty return URL the same as an absent one', () => {
    render(<Screen returnUrl="" />);

    expect(screen.queryByRole('link', { name: 'Volver al comercio' })).not.toBeInTheDocument();
  });

  it('omits the return link when the URL is not http(s)', () => {
    render(<Screen returnUrl="javascript:alert(1)" />);

    expect(screen.queryByRole('link', { name: 'Volver al comercio' })).not.toBeInTheDocument();
  });
});

describe('HostedCheckoutWidget payment link terminals', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    clearWalletCatalogCache();
    vi.useFakeTimers();
    Reflect.deleteProperty(window, 'location');
    (window as unknown as { location: { href: string } }).location = { href: '' };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => [] }),
    );
  });

  afterEach(() => {
    clearWalletCatalogCache();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    (window as unknown as { location: Location }).location = originalLocation;
  });

  it('shows the paid screen for link_status paid, including after expiry, and does not redirect', async () => {
    render(
      <HostedCheckoutWidget
        session={aSession({
          [PAYMENT_LINK_STATUS_FIELD]: 'paid',
          expires_at: new Date(Date.now() - 60_000).toISOString(),
          status: 'pending',
        })}
        checkoutUrl={CHECKOUT_URL}
      />,
    );

    expect(screen.getByText(PAID_TITLE)).toBeInTheDocument();
    expect(screen.getByText(BODY)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al comercio' })).toHaveAttribute('href', RETURN_URL);
    expect(screen.queryByText('Pago vencido')).not.toBeInTheDocument();
    expect(screen.queryByText('¡Pago completado!')).not.toBeInTheDocument();
    expect(screen.queryByText('Escaneá con tu app compatible con Fluxis')).not.toBeInTheDocument();

    await advanceSeconds(20);
    expect(window.location.href).toBe('');
  });

  it('shows the unavailable screen for link_status unavailable and hides the return link without a URL', () => {
    render(
      <HostedCheckoutWidget
        session={aSession({
          [PAYMENT_LINK_STATUS_FIELD]: 'unavailable',
          return_url: undefined,
          status: 'selecting_asset',
        })}
        checkoutUrl={CHECKOUT_URL}
      />,
    );

    expect(screen.getByText(UNAVAILABLE_TITLE)).toBeInTheDocument();
    expect(screen.getByText(BODY)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Volver al comercio' })).not.toBeInTheDocument();
    expect(screen.queryByText(PAID_TITLE)).not.toBeInTheDocument();
  });

  it('shows the paid screen when starting checkout fails with payment_link_already_paid', () => {
    render(
      <HostedCheckoutWidget
        session={aSession({ [PAYMENT_LINK_STATUS_FIELD]: 'active', status: 'pending' })}
        checkoutUrl={CHECKOUT_URL}
        paymentLinkError={PAYMENT_LINK_ALREADY_PAID_ERROR}
      />,
    );

    expect(screen.getByText(PAID_TITLE)).toBeInTheDocument();
    expect(screen.queryByText('Escaneá con tu app compatible con Fluxis')).not.toBeInTheDocument();
  });

  it('shows the unavailable screen when starting checkout fails with payment_link_unavailable', () => {
    render(
      <HostedCheckoutWidget
        session={aSession({ status: 'expired' })}
        checkoutUrl={CHECKOUT_URL}
        paymentLinkError={PAYMENT_LINK_UNAVAILABLE_ERROR}
      />,
    );

    expect(screen.getByText(UNAVAILABLE_TITLE)).toBeInTheDocument();
    expect(screen.queryByText('Pago vencido')).not.toBeInTheDocument();
  });

  it('keeps an active link, and a link with no status, on the existing screens', async () => {
    const { rerender } = render(
      <HostedCheckoutWidget
        session={aSession({ [PAYMENT_LINK_STATUS_FIELD]: 'active', status: 'completed' })}
        checkoutUrl={CHECKOUT_URL}
      />,
    );

    expect(screen.getByText('¡Pago completado!')).toBeInTheDocument();
    expect(screen.queryByText(PAID_TITLE)).not.toBeInTheDocument();

    rerender(
      <HostedCheckoutWidget
        session={aSession({ status: 'expired' })}
        checkoutUrl={CHECKOUT_URL}
        paymentLinkError="select_asset_failed"
      />,
    );

    expect(screen.getByText('Pago vencido')).toBeInTheDocument();
    expect(screen.queryByText(PAID_TITLE)).not.toBeInTheDocument();
    expect(screen.queryByText(UNAVAILABLE_TITLE)).not.toBeInTheDocument();

    rerender(
      <HostedCheckoutWidget
        session={aSession({
          [PAYMENT_LINK_STATUS_FIELD]: 'active',
          status: 'confirming',
        })}
        checkoutUrl={CHECKOUT_URL}
      />,
    );

    expect(screen.getByText('Ya detectamos tu pago, espera un momento por favor')).toBeInTheDocument();
  });

  it.each(['paid', 'unavailable'] as const)(
    'keeps the shopper who just paid on confirming and completed when the link is %s',
    (linkStatus) => {
      const { rerender } = render(
        <HostedCheckoutWidget
          session={aSession({ [PAYMENT_LINK_STATUS_FIELD]: linkStatus, status: 'confirming' })}
          checkoutUrl={CHECKOUT_URL}
        />,
      );

      expect(screen.getByText('Ya detectamos tu pago, espera un momento por favor')).toBeInTheDocument();
      expect(screen.queryByText(PAID_TITLE)).not.toBeInTheDocument();
      expect(screen.queryByText(UNAVAILABLE_TITLE)).not.toBeInTheDocument();

      rerender(
        <HostedCheckoutWidget
          session={aSession({ [PAYMENT_LINK_STATUS_FIELD]: linkStatus, status: 'completed' })}
          checkoutUrl={CHECKOUT_URL}
        />,
      );

      expect(screen.getByText('¡Pago completado!')).toBeInTheDocument();
      expect(screen.queryByText(PAID_TITLE)).not.toBeInTheDocument();
      expect(screen.queryByText(UNAVAILABLE_TITLE)).not.toBeInTheDocument();
    },
  );

  it('still closes the link over an expired attempt of this session', () => {
    render(
      <HostedCheckoutWidget
        session={aSession({ [PAYMENT_LINK_STATUS_FIELD]: 'paid', status: 'expired' })}
        checkoutUrl={CHECKOUT_URL}
      />,
    );

    expect(screen.getByText(PAID_TITLE)).toBeInTheDocument();
    expect(screen.queryByText('Pago vencido')).not.toBeInTheDocument();
  });
});
