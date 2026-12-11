import type { CheckoutSession, PaymentStatusBadgeProps } from '../types.js';
import { tint } from '../theme/css.js';

type StatusConfig = { background: string; color: string; label: string };

const PRIMARY = 'var(--fluxis-color-primary, #2563eb)';
const MUTED = 'var(--fluxis-color-muted, #64748b)';
const FG = 'var(--fluxis-color-fg, #0f172a)';

// The label sits on a tint of its own color, so it is pulled towards the text color to keep
// its contrast on any background.
const PENDING: Omit<StatusConfig, 'label'> = {
  background: tint(PRIMARY, 10),
  color: `color-mix(in srgb, ${PRIMARY} 85%, ${FG})`,
};

const STATUS_CONFIG: Record<CheckoutSession['status'], StatusConfig> = {
  pending: { ...PENDING, label: 'Pendiente de pago' },
  selecting_asset: { ...PENDING, label: 'Pendiente de pago' },
  confirming: {
    background: tint('var(--fluxis-color-warning, #f59e0b)', 10),
    color: 'var(--fluxis-color-warning, #b45309)',
    label: 'Confirmando',
  },
  completed: {
    background: tint('var(--fluxis-color-success, #16a34a)', 10),
    color: 'var(--fluxis-color-success, #15803d)',
    label: 'Completado',
  },
  underpaid: {
    background: tint('var(--fluxis-color-warning, #f59e0b)', 10),
    color: 'var(--fluxis-color-warning, #b45309)',
    label: 'Pago incompleto',
  },
  expired: {
    background: tint(MUTED, 10),
    color: `color-mix(in srgb, ${MUTED} 65%, ${FG})`,
    label: 'Expirado',
  },
};

export function PaymentStatusBadge({ status, className }: PaymentStatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '0.25rem 0.75rem',
        borderRadius: '9999px',
        fontSize: '0.75rem',
        fontWeight: 600,
        letterSpacing: '0.025em',
        background: config.background,
        color: config.color,
      }}
    >
      {config.label}
    </span>
  );
}
