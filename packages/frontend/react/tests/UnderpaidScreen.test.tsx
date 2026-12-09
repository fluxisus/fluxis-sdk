import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutWidget } from '../src/components/CheckoutWidget.js';
import { UnderpaidScreen } from '../src/components/checkout/StatusScreens.js';
import { HostedCheckoutWidget } from '../src/hosted/HostedCheckoutWidget.js';
import type { CheckoutSession } from '../src/types.js';

const CHECKOUT_URL = 'https://checkout.stgfluxis.us/checkout/pay/abc';
const RETURN_URL = 'https://example.com/order/1';

const UNDERPAID_COPY = 'Detectamos tu pago. Está en revisión y el comercio ya fue notificado.';

function aSession(overrides: Partial<CheckoutSession> = {}): CheckoutSession {
  return {
    id: 'session-underpaid',
    amount: '100.00',
    currency: 'ARS',
    expires_at: new Date(Date.now() + 60_000).toISOString(),
    status: 'underpaid',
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

describe('UnderpaidScreen', () => {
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

  it('says the payment was detected, is under review, and the merchant was notified', () => {
    render(<UnderpaidScreen returnUrl={RETURN_URL} />);

    expect(screen.getByText('Pago incompleto')).toBeInTheDocument();
    expect(screen.getByText(UNDERPAID_COPY)).toBeInTheDocument();
    expect(screen.queryByText('¡Pago completado!')).not.toBeInTheDocument();
    expect(screen.queryByText('Pago vencido')).not.toBeInTheDocument();
    expect(screen.queryByText('Enviaremos tu recibo a tu email')).not.toBeInTheDocument();
  });

  it('links back to the merchant and does not redirect on its own', async () => {
    render(<UnderpaidScreen returnUrl={RETURN_URL} />);

    expect(screen.getByRole('link', { name: 'Volver al comercio' })).toHaveAttribute('href', RETURN_URL);

    await advanceSeconds(20);

    expect(window.location.href).toBe('');
    expect(screen.getByRole('link', { name: 'Volver al comercio' })).toBeInTheDocument();
  });

  it('omits the return link when there is no return URL', async () => {
    render(<UnderpaidScreen />);

    expect(screen.queryByRole('link', { name: 'Volver al comercio' })).not.toBeInTheDocument();

    await advanceSeconds(20);

    expect(window.location.href).toBe('');
  });

  it('treats an empty return URL the same as an absent one', () => {
    render(<UnderpaidScreen returnUrl="" />);

    expect(screen.queryByRole('link', { name: 'Volver al comercio' })).not.toBeInTheDocument();
  });
});

describe('UnderpaidScreen return link', () => {
  it.each([
    ['a javascript: URL', 'javascript:alert(1)'],
    ['a relative path', '/order/1'],
    ['a URL with credentials', 'https://user:pass@example.com/order/1'],
  ])('renders no link for %s', (_name, returnUrl) => {
    render(<UnderpaidScreen returnUrl={returnUrl} />);

    expect(screen.getByText('Pago incompleto')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('keeps an already encoded return URL as it came', () => {
    const encoded = 'https://example.com/order?name=Jos%C3%A9%20P%C3%A9rez&next=https%3A%2F%2Fexample.com%2Fok';
    render(<UnderpaidScreen returnUrl={encoded} />);

    expect(screen.getByRole('link', { name: 'Volver al comercio' })).toHaveAttribute('href', encoded);
  });
});

describe('underpaid on a payment link that is closed', () => {
  it.each(['paid', 'unavailable'] as const)(
    'HostedCheckoutWidget keeps Pago incompleto when the link reads %s',
    (linkStatus) => {
      render(
        <HostedCheckoutWidget
          session={{ ...aSession(), link_status: linkStatus }}
          checkoutUrl={CHECKOUT_URL}
        />,
      );

      expect(screen.getByText('Pago incompleto')).toBeInTheDocument();
      expect(screen.queryByText('Este link ya fue pagado')).not.toBeInTheDocument();
      expect(screen.queryByText('Este link ya no está disponible')).not.toBeInTheDocument();
    },
  );
});

describe('checkout widgets route underpaid away from completed, expired, and pending', () => {
  it('HostedCheckoutWidget shows the underpaid screen, including after expiry', () => {
    render(
      <HostedCheckoutWidget
        session={aSession({ expires_at: new Date(Date.now() - 60_000).toISOString() })}
        checkoutUrl={CHECKOUT_URL}
      />,
    );

    expect(screen.getByText('Pago incompleto')).toBeInTheDocument();
    expect(screen.getByText(UNDERPAID_COPY)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al comercio' })).toHaveAttribute('href', RETURN_URL);
    expect(screen.queryByText('¡Pago completado!')).not.toBeInTheDocument();
    expect(screen.queryByText('Pago vencido')).not.toBeInTheDocument();
    expect(screen.queryByText('Escaneá con tu app compatible con Fluxis')).not.toBeInTheDocument();
  });

  it('HostedCheckoutWidget hides the return link when the session has no return_url', () => {
    render(
      <HostedCheckoutWidget
        session={aSession({ return_url: undefined })}
        checkoutUrl={CHECKOUT_URL}
      />,
    );

    expect(screen.getByText('Pago incompleto')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Volver al comercio' })).not.toBeInTheDocument();
  });

  it('HostedCheckoutWidget still shows completed and expired on those statuses', () => {
    const { rerender } = render(
      <HostedCheckoutWidget
        session={aSession({
          status: 'completed',
          return_url: undefined,
          expires_at: new Date(Date.now() - 60_000).toISOString(),
        })}
        checkoutUrl={CHECKOUT_URL}
      />,
    );

    expect(screen.getByText('¡Pago completado!')).toBeInTheDocument();
    expect(screen.queryByText('Pago incompleto')).not.toBeInTheDocument();
    expect(screen.queryByText('Pago vencido')).not.toBeInTheDocument();

    rerender(
      <HostedCheckoutWidget
        session={aSession({ status: 'expired', expires_at: new Date(Date.now() + 60_000).toISOString() })}
        checkoutUrl={CHECKOUT_URL}
      />,
    );

    expect(screen.getByText('Pago vencido')).toBeInTheDocument();
    expect(screen.queryByText('Pago incompleto')).not.toBeInTheDocument();
    expect(screen.queryByText('¡Pago completado!')).not.toBeInTheDocument();
  });

  it('CheckoutWidget shows the underpaid screen instead of the pending one', () => {
    render(<CheckoutWidget session={aSession({ expires_at: new Date(Date.now() - 60_000).toISOString() })} />);

    expect(screen.getByText('Pago incompleto')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al comercio' })).toHaveAttribute('href', RETURN_URL);
    expect(screen.queryByText('¡Pago completado!')).not.toBeInTheDocument();
    expect(screen.queryByText('Pago vencido')).not.toBeInTheDocument();
  });
});
