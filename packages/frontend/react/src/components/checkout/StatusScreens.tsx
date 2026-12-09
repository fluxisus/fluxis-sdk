import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { CheckoutSession } from '../../types.js';
import { tint } from '../../theme/css.js';

const AUTO_REDIRECT_SECONDS = 12;
const SUCCESS = 'var(--fluxis-color-success, #00d086)';
const WARNING = 'var(--fluxis-color-warning, #f59e0b)';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * `encodeURI` keeps raw HTML meta-characters out of the value written to the DOM. A parsed
 * `URL.href` is already percent-encoded, so on its own it would encode every `%` a second time
 * and send the shopper to a different address (`?name=Jos%C3%A9` → `?name=Jos%25C3%25A9`).
 * Every `%25` in its output came from a `%` of the input, so turning them back undoes exactly
 * that. The brackets of an IPv6 host are turned back too, and before the `%`: afterwards an
 * escaped bracket of the input (`%255B` at this point) would look like one escaped here.
 */
function encodeParsedHref(href: string): string {
  return encodeURI(href).replace(/%5B/g, '[').replace(/%5D/g, ']').replace(/%25/g, '%');
}

/**
 * Absolute http(s) URL with no embedded credentials, ready to write into `href` or
 * `location.href`, or undefined. `javascript:` and every other scheme are rejected.
 */
function absoluteHttpUrl(value: string | undefined): string | undefined {
  if (typeof value !== 'string' || value.length === 0) return undefined;
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return undefined;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
  if (parsed.username !== '' || parsed.password !== '') return undefined;
  return encodeParsedHref(parsed.href);
}

const SPIN_KEYFRAMES = `@keyframes fluxis-checkout-spin { to { transform: rotate(360deg); } }`;

const mutedText: CSSProperties = {
  margin: 0,
  color: 'var(--fluxis-color-muted, #64748b)',
  textAlign: 'center',
  fontSize: '0.875rem',
};

function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function ConfirmingScreen({
  className,
  style,
}: {
  session?: CheckoutSession;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={className} style={style}>
      <style>{SPIN_KEYFRAMES}</style>
      <div
        role="status"
        aria-label="Confirmando pago"
        style={{
          width: '2.5rem',
          height: '2.5rem',
          borderRadius: '50%',
          border: '3px solid var(--fluxis-color-border, #e2e8f0)',
          borderTopColor: 'var(--fluxis-color-primary, #2563eb)',
          animation: 'fluxis-checkout-spin 0.8s linear infinite',
        }}
      />
      <p style={mutedText}>Ya detectamos tu pago, espera un momento por favor</p>
    </div>
  );
}

/**
 * `returnUrl` is optional because core-api omits `return_url` entirely for a point of sale with
 * no configured one. Payment links in particular have no merchant page to go back to. An absolute
 * http(s) URL with no credentials still auto-redirects after AUTO_REDIRECT_SECONDS. The countdown
 * is no longer shown because the completed UI now collects an email for the receipt. Any other
 * value is ignored: a `javascript:` URL would run as script.
 */
export function CompletedScreen({
  returnUrl,
  className,
  style,
}: {
  session?: CheckoutSession;
  returnUrl?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const destination = absoluteHttpUrl(returnUrl);
  const [secondsLeft, setSecondsLeft] = useState(AUTO_REDIRECT_SECONDS);

  useEffect(() => {
    if (!destination) return;
    if (secondsLeft <= 0) {
      window.location.href = destination;
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [destination, secondsLeft]);

  return (
    <div className={className} style={style}>
      <div
        aria-hidden="true"
        style={{
          width: '4rem',
          height: '4rem',
          borderRadius: '50%',
          background: tint(SUCCESS, 12),
          color: SUCCESS,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.75rem',
        }}
      >
        ✓
      </div>
      <p style={{ margin: 0, fontWeight: 600, fontSize: '1.125rem' }}>¡Pago completado!</p>
      <ReceiptEmailForm />
    </div>
  );
}

function ReceiptEmailForm() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState(false);
  const valid = isValidEmail(email);
  const showError = touched && email.trim().length > 0 && !valid;

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '20rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: '0.75rem',
      }}
    >
      <p style={mutedText}>Enviaremos tu recibo a tu email</p>
      <input
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="tu@email.com"
        value={email}
        disabled={sent}
        onChange={(event) => setEmail(event.target.value)}
        onBlur={() => setTouched(true)}
        aria-invalid={showError}
        aria-describedby={showError ? 'fluxis-receipt-email-error' : undefined}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          padding: '0.75rem 0.875rem',
          border: `1px solid ${showError ? 'var(--fluxis-color-danger, #dc2626)' : 'var(--fluxis-color-border, #e2e8f0)'}`,
          borderRadius: 'var(--fluxis-radius, 0.75rem)',
          background: 'var(--fluxis-color-bg, #ffffff)',
          color: 'var(--fluxis-color-fg, #0f172a)',
          font: 'inherit',
          fontSize: '0.875rem',
        }}
      />
      {showError ? (
        <p
          id="fluxis-receipt-email-error"
          style={{ margin: 0, fontSize: '0.75rem', color: 'var(--fluxis-color-danger, #dc2626)', textAlign: 'center' }}
        >
          Ingresá un email válido
        </p>
      ) : null}
      {sent ? (
        <button
          type="button"
          disabled
          style={{
            alignSelf: 'center',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0.5rem 1rem',
            border: 'none',
            borderRadius: 'var(--fluxis-radius, 0.75rem)',
            background: 'var(--fluxis-color-bg, #ffffff)',
            color: 'var(--fluxis-color-muted, #64748b)',
            font: 'inherit',
            fontWeight: 600,
            fontSize: '0.875rem',
            cursor: 'default',
          }}
        >
          Enviado
        </button>
      ) : valid ? (
        <button
          type="button"
          onClick={() => setSent(true)}
          style={{
            alignSelf: 'center',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0.5rem 1rem',
            border: 'none',
            borderRadius: 'var(--fluxis-radius, 0.75rem)',
            background: SUCCESS,
            color: 'var(--fluxis-color-on-success, #ffffff)',
            font: 'inherit',
            fontWeight: 600,
            fontSize: '0.875rem',
            cursor: 'pointer',
          }}
        >
          Enviar
        </button>
      ) : null}
    </div>
  );
}

const LINK_TERMINAL_BODY = 'Si tenés dudas, contactá al comercio.';

const merchantReturnLinkStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '0.75rem 1.5rem',
  border: '1px solid var(--fluxis-color-border, #e2e8f0)',
  color: 'var(--fluxis-color-fg, #0f172a)',
  borderRadius: 'var(--fluxis-radius, 0.75rem)',
  font: 'inherit',
  fontWeight: 600,
  fontSize: '0.875rem',
  textDecoration: 'none',
};

/**
 * Renders "Volver al comercio" only for an absolute http(s) URL with no credentials.
 * A `javascript:` URL never reaches `href`.
 */
function MerchantReturnLink({ returnUrl }: { returnUrl?: string }) {
  const href = absoluteHttpUrl(returnUrl);
  if (!href) return null;
  return (
    <a href={href} style={merchantReturnLinkStyle}>
      Volver al comercio
    </a>
  );
}

/**
 * Shared layout for a single-use link the shopper can no longer pay. The return link renders
 * only for an absolute http(s) URL. There is no countdown and no automatic redirect.
 */
function PaymentLinkTerminalLayout({
  title,
  mark,
  returnUrl,
  className,
  style,
}: {
  title: string;
  mark: string;
  returnUrl?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={className} style={style}>
      <div
        aria-hidden="true"
        style={{
          width: '4rem',
          height: '4rem',
          borderRadius: '50%',
          background: tint('var(--fluxis-color-muted, #64748b)', 10),
          color: 'var(--fluxis-color-muted, #64748b)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.75rem',
        }}
      >
        {mark}
      </div>
      <p style={{ margin: 0, fontWeight: 600, fontSize: '1.125rem' }}>{title}</p>
      <p style={mutedText}>{LINK_TERMINAL_BODY}</p>
      <MerchantReturnLink returnUrl={returnUrl} />
    </div>
  );
}

/**
 * Terminal screen for a single-use payment link that already took its payment.
 * No automatic redirect.
 */
export function PaymentLinkPaidScreen({
  returnUrl,
  className,
  style,
}: {
  session?: CheckoutSession;
  returnUrl?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <PaymentLinkTerminalLayout
      title="Este link ya fue pagado"
      mark="✓"
      returnUrl={returnUrl}
      className={className}
      style={style}
    />
  );
}

/**
 * Terminal screen for a single-use payment link that was deleted or disabled.
 * Same body and return-link rules as {@link PaymentLinkPaidScreen}.
 */
export function PaymentLinkUnavailableScreen({
  returnUrl,
  className,
  style,
}: {
  session?: CheckoutSession;
  returnUrl?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <PaymentLinkTerminalLayout
      title="Este link ya no está disponible"
      mark="×"
      returnUrl={returnUrl}
      className={className}
      style={style}
    />
  );
}

/**
 * Terminal screen for a transfer that arrived short of the amount, including when it does not
 * cover the developer fee. The shopper is told the payment was detected, it is under review, and
 * the merchant was already notified. A return link renders only when `returnUrl` is set. There is
 * no countdown and no automatic redirect.
 */
export function UnderpaidScreen({
  returnUrl,
  className,
  style,
}: {
  session?: CheckoutSession;
  returnUrl?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const hasReturnUrl = typeof returnUrl === 'string' && returnUrl.length > 0;

  return (
    <div className={className} style={style}>
      <div
        aria-hidden="true"
        style={{
          width: '4rem',
          height: '4rem',
          borderRadius: '50%',
          background: tint(WARNING, 12),
          color: WARNING,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.75rem',
          fontWeight: 700,
        }}
      >
        !
      </div>
      <p style={{ margin: 0, fontWeight: 600, fontSize: '1.125rem' }}>Pago incompleto</p>
      <p style={mutedText}>
        Detectamos tu pago. Está en revisión y el comercio ya fue notificado.
      </p>

      {hasReturnUrl && (
        <a
          href={returnUrl}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '0.75rem 1.5rem',
            border: '1px solid var(--fluxis-color-border, #e2e8f0)',
            color: 'var(--fluxis-color-fg, #0f172a)',
            borderRadius: 'var(--fluxis-radius, 0.75rem)',
            font: 'inherit',
            fontWeight: 600,
            fontSize: '0.875rem',
            textDecoration: 'none',
          }}
        >
          Volver al comercio
        </a>
      )}
    </div>
  );
}

/**
 * `onRetry` is injected rather than defaulting to a page reload. Reloading only re-reads the same
 * expired payment request, so the shopper sees the identical screen and nothing appears to happen.
 * Whether a retry is even possible depends on how the session was addressed: a payment link can
 * open a fresh request from its code, while a session addressed by payment-request id cannot —
 * only the merchant can create a new one. Callers that cannot recover omit the prop and the button
 * is not rendered, instead of offering an action that silently does nothing.
 */
export function ExpiredScreen({
  onRetry,
  isRetrying,
  returnUrl,
  className,
  style,
}: {
  onRetry?: () => Promise<void>;
  isRetrying?: boolean;
  returnUrl?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={className} style={style}>
      <div
        aria-hidden="true"
        style={{
          width: '4rem',
          height: '4rem',
          borderRadius: '50%',
          background: tint('var(--fluxis-color-muted, #64748b)', 10),
          color: 'var(--fluxis-color-muted, #64748b)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.75rem',
        }}
      >
        ⏱
      </div>
      <p style={{ margin: 0, fontWeight: 600, fontSize: '1.125rem' }}>Pago vencido</p>
      <p style={mutedText}>
        {onRetry
          ? 'Este pedido de pago ha expirado.'
          : 'Este pedido de pago ha expirado. Pedí uno nuevo al comercio.'}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={() => onRetry()}
          disabled={isRetrying}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '0.75rem 1.5rem',
            background: 'none',
            border: '1px solid var(--fluxis-color-border, #e2e8f0)',
            color: 'var(--fluxis-color-fg, #0f172a)',
            borderRadius: 'var(--fluxis-radius, 0.75rem)',
            cursor: isRetrying ? 'default' : 'pointer',
            opacity: isRetrying ? 0.6 : 1,
            font: 'inherit',
            fontWeight: 600,
            fontSize: '0.875rem',
          }}
        >
          {isRetrying ? 'Generando…' : 'Reintentar'}
        </button>
      )}

      {!onRetry && <MerchantReturnLink returnUrl={returnUrl} />}
    </div>
  );
}
