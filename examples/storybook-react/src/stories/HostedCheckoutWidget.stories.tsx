import type { Meta, StoryObj } from '@storybook/react';
import {
  HostedCheckoutWidget,
  PAYMENT_LINK_ALREADY_PAID_ERROR,
  PAYMENT_LINK_STATUS_FIELD,
  PAYMENT_LINK_UNAVAILABLE_ERROR,
} from '@fluxisus/react';
import type { CheckoutSession } from '@fluxisus/react';

const BASE_SESSION: CheckoutSession = {
  id: 'cso_demo_123456',
  amount: '10.00',
  currency: 'ARS',
  expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  status: 'pending',
  return_url: 'https://example.com/order/123/success',
};

const meta: Meta<typeof HostedCheckoutWidget> = {
  title: 'Checkout/HostedCheckoutWidget',
  component: HostedCheckoutWidget,
  args: {
    checkoutUrl: 'https://checkout.stgfluxis.us/checkout/pay/demo',
    session: BASE_SESSION,
  },
};

export default meta;
type Story = StoryObj<typeof HostedCheckoutWidget>;

export const Paid: Story = {
  args: {
    session: { ...BASE_SESSION, [PAYMENT_LINK_STATUS_FIELD]: 'paid' },
  },
};

export const PaidWithoutReturnUrl: Story = {
  name: 'Paid, no return URL',
  args: {
    session: { ...BASE_SESSION, [PAYMENT_LINK_STATUS_FIELD]: 'paid', return_url: undefined },
  },
};

export const Unavailable: Story = {
  args: {
    session: { ...BASE_SESSION, [PAYMENT_LINK_STATUS_FIELD]: 'unavailable' },
  },
};

export const UnavailableWithoutReturnUrl: Story = {
  name: 'Unavailable, no return URL',
  args: {
    session: { ...BASE_SESSION, [PAYMENT_LINK_STATUS_FIELD]: 'unavailable', return_url: undefined },
  },
};

export const AlreadyPaidError: Story = {
  name: 'Start error: already paid',
  args: {
    session: { ...BASE_SESSION, [PAYMENT_LINK_STATUS_FIELD]: 'active' },
    paymentLinkError: PAYMENT_LINK_ALREADY_PAID_ERROR,
  },
};

export const UnavailableError: Story = {
  name: 'Start error: unavailable',
  args: {
    session: BASE_SESSION,
    paymentLinkError: PAYMENT_LINK_UNAVAILABLE_ERROR,
  },
};
