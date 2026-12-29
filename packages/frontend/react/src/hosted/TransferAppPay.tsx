import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { CheckoutPaymentOption, ManualTransferData } from '../types.js';
import { capitalizeFirst } from '../utils/checkoutFormat.js';
import { scaledRadius, tint } from '../theme/css.js';
import { LockedAssetNote } from './AssetPicker.js';
import { buildWalletLink, supportedPaymentOptions } from './normalizeWalletCatalog.js';
import type { WalletCatalogApp } from './types.js';
import { findAsset } from './uniqueAssets.js';
import { useUniqueAssets } from './useUniqueAssets.js';

const FG = 'var(--fluxis-color-fg, #0f172a)';
const BG = 'var(--fluxis-color-bg, #ffffff)';
const MUTED = 'var(--fluxis-color-muted, #64748b)';
const BORDER = 'var(--fluxis-color-border, #e2e8f0)';
const RADIUS = 'var(--fluxis-radius, 0.75rem)';

/** How long to wait for the host to hand back the transfer after `onSelectAsset` resolves. */
const TRANSFER_TIMEOUT_MS = 10000;

interface TransferAppProps {
  app: WalletCatalogApp;
  naspipToken?: string;
  checkoutUrl?: string;
  paymentOptions?: CheckoutPaymentOption[];
  manualTransfer?: ManualTransferData;
  onSelectAsset?: (assetId: string) => Promise<void>;
  assetLocked?: boolean;
}

function sameOption(option: CheckoutPaymentOption, transfer: ManualTransferData | undefined) {
  return (
    Boolean(transfer) &&
    option.symbol.toLowerCase() === transfer!.crypto_asset.toLowerCase() &&
    option.network.toLowerCase() === transfer!.network.toLowerCase()
  );
}

function linkFor({ app, naspipToken, checkoutUrl, manualTransfer }: TransferAppProps) {
  return manualTransfer
    ? buildWalletLink(app, { naspipToken, checkoutUrl, transfer: manualTransfer })
    : undefined;
}

/** Whether a transfer-deeplink app can be offered for this session. */
export function canOfferTransferApp(props: TransferAppProps): boolean {
  if (props.manualTransfer) return Boolean(linkFor(props));
  return Boolean(props.onSelectAsset) && supportedPaymentOptions(props.app, props.paymentOptions).length > 0;
}

function choosableOptions(props: TransferAppProps): CheckoutPaymentOption[] {
  const { app, paymentOptions, manualTransfer, onSelectAsset, assetLocked } = props;
  const options = onSelectAsset ? supportedPaymentOptions(app, paymentOptions) : [];
  if (!manualTransfer) return options;
  const current = options.find((option) => sameOption(option, manualTransfer));
  if (assetLocked || !current) {
    return [
      {
        unique_asset_id: current?.unique_asset_id ?? 'current',
        symbol: manualTransfer.crypto_asset,
        network: manualTransfer.network,
      },
    ];
  }
  return options;
}

/**
 * Bottom sheet that selects an asset and then offers a plain link to the wallet. The link is
 * opened by its own tap: iOS may skip the app when a page navigates after an async wait.
 */
export function TransferAppSheet({
  assetsUrl,
  total,
  onClose,
  ...props
}: TransferAppProps & { assetsUrl?: string; total?: string; onClose: () => void }) {
  const { app, manualTransfer, onSelectAsset, assetLocked } = props;
  const { assets } = useUniqueAssets({ assetsUrl });
  const options = choosableOptions(props);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [awaiting, setAwaiting] = useState(false);
  const [failedId, setFailedId] = useState<string | null>(null);
  const startedRef = useRef(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const link = linkFor(props);
  const locked = Boolean(assetLocked && manualTransfer);

  function select(id: string) {
    if (!onSelectAsset || pendingId) return;
    setFailedId(null);
    setPendingId(id);
    onSelectAsset(id).then(
      () => setAwaiting(true),
      () => {
        setPendingId(null);
        setFailedId(id);
      },
    );
  }

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    if (!manualTransfer && options[0]) select(options[0].unique_asset_id);
    // Only once, when the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!awaiting) return;
    if (manualTransfer) {
      setAwaiting(false);
      setPendingId(null);
      if (!link) setFailedId(pendingId);
      return;
    }
    const id = setTimeout(() => {
      setAwaiting(false);
      setPendingId(null);
      setFailedId(pendingId);
    }, TRANSFER_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [awaiting, manualTransfer, link, pendingId]);

  useEffect(() => {
    closeRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const networks = [...new Set(options.map((option) => option.network.toLowerCase()))];
  const multipleNetworks = networks.length > 1;
  const heading =
    options.length <= 1
      ? 'Vas a pagar con'
      : multipleNetworks
        ? 'Elegí la moneda y la red'
        : `Elegí con qué moneda vas a pagar en ${capitalizeFirst(networks[0]!)}`;

  // The label comes from the assets data, falling back to the option's own network.
  const networkLabel = (option: CheckoutPaymentOption) => {
    const network = option.network.toLowerCase();
    const sameNetwork = assets.filter((asset) => asset.network.toLowerCase() === network);
    const match =
      sameNetwork.find((asset) => asset.token_symbol.toLowerCase() === option.symbol.toLowerCase()) ?? sameNetwork[0];
    return match?.network_name || capitalizeFirst(network);
  };
  const ready = Boolean(link) && !pendingId;
  const title = `Pagar con ${app.displayName}`;

  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, background: tint(FG, 45) }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '32rem',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
          boxSizing: 'border-box',
          padding: '0.625rem 1.25rem calc(1.5rem + env(safe-area-inset-bottom, 0px))',
          background: BG,
          color: FG,
          borderRadius: `${scaledRadius(5, 3)} ${scaledRadius(5, 3)} 0 0`,
          boxShadow: '0 -8px 30px rgba(15, 23, 42, 0.18)',
          fontFamily: 'var(--fluxis-font-family, system-ui, -apple-system, sans-serif)',
        }}
      >
        <div style={{ flexShrink: 0, width: '40px', height: '4px', borderRadius: '9999px', background: BORDER, margin: '0 auto 0.875rem' }} />
        <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <img src={app.imageUrl} alt="" width={36} height={36} style={logoStyle} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '1.0625rem', fontWeight: 700 }}>{title}</div>
            {total ? <div style={{ fontSize: '0.8125rem', color: MUTED }}>Total: {total}</div> : null}
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            style={{
              width: '32px',
              height: '32px',
              flexShrink: 0,
              border: 'none',
              borderRadius: '50%',
              background: tint(FG, 6),
              color: MUTED,
              fontSize: '18px',
              lineHeight: 1,
              cursor: 'pointer',
            }}
          >
            ×
          </button>
        </div>

        <p style={{ flexShrink: 0, margin: '0.875rem 0 0.625rem', fontSize: '0.8125rem', fontWeight: 600 }}>
          {heading}
        </p>

        <div
          role="radiogroup"
          aria-label={multipleNetworks ? 'Moneda y red' : 'Moneda'}
          // Only the options scroll, so the header and the button to open the app stay in view.
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            flex: '0 1 auto',
            minHeight: '4.5rem',
            maxHeight: '16.5rem',
            overflowY: 'auto',
            overscrollBehavior: 'contain',
          }}
        >
          {options.map((option) => {
            const isPending = pendingId === option.unique_asset_id;
            const checked = pendingId ? isPending : sameOption(option, manualTransfer);
            const asset = findAsset(assets, option.symbol, option.network);
            return (
              <button
                key={option.unique_asset_id}
                type="button"
                role="radio"
                aria-checked={checked}
                disabled={Boolean(pendingId)}
                onClick={() => {
                  if (!checked) select(option.unique_asset_id);
                }}
                style={{
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '0.75rem 0.875rem',
                  border: `1.5px solid ${checked ? FG : BORDER}`,
                  borderRadius: RADIUS,
                  background: checked ? tint(FG, 3) : BG,
                  color: FG,
                  fontFamily: 'inherit',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <span style={{ position: 'relative', width: '36px', height: '36px', flexShrink: 0, borderRadius: '50%', background: BORDER }}>
                  {asset?.token_image_url ? (
                    <img src={asset.token_image_url} alt="" width={36} height={36} style={{ borderRadius: '50%', display: 'block' }} />
                  ) : null}
                  {asset?.network_image_url ? (
                    <img
                      src={asset.network_image_url}
                      alt=""
                      width={16}
                      height={16}
                      style={{ position: 'absolute', right: '-3px', bottom: '-3px', borderRadius: '50%', border: `2px solid ${BG}`, background: BG }}
                    />
                  ) : null}
                </span>
                <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: '0.9375rem', fontWeight: 600 }}>{option.symbol}</span>
                  <span style={{ fontSize: '0.75rem', color: MUTED }}>
                    {networkLabel(option)}
                  </span>
                </span>
                {checked && !pendingId && manualTransfer ? (
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    {manualTransfer.crypto_amount}
                  </span>
                ) : null}
                <span
                  aria-hidden="true"
                  style={{
                    width: '18px',
                    height: '18px',
                    flexShrink: 0,
                    boxSizing: 'border-box',
                    borderRadius: '50%',
                    border: checked ? `5.5px solid ${FG}` : `1.5px solid ${tint(FG, 25)}`,
                  }}
                />
              </button>
            );
          })}
        </div>

        {locked ? (
          <div style={{ flexShrink: 0 }}>
            <LockedAssetNote />
          </div>
        ) : null}

        {failedId && !pendingId ? (
          <p role="alert" style={{ flexShrink: 0, margin: '0.75rem 0 0', fontSize: '0.8125rem', color: 'var(--fluxis-color-danger, #dc2626)', textAlign: 'center' }}>
            No pudimos preparar tu pago con {app.displayName}. Intentá de nuevo.
          </p>
        ) : null}

        {ready ? (
          <a href={link} style={openStyle(false)}>
            Abrir {app.displayName}
          </a>
        ) : failedId && !pendingId ? (
          <button type="button" onClick={() => select(failedId)} style={openStyle(false)}>
            Reintentar
          </button>
        ) : (
          <button type="button" disabled style={openStyle(true)}>
            Preparando tu pago…
          </button>
        )}
        <p style={{ flexShrink: 0, margin: '0.625rem 0 0', textAlign: 'center', fontSize: '0.75rem', color: MUTED }}>
          Te llevamos a la app de {app.displayName} con el monto y la dirección ya cargados. No incluye la comisión de{' '}
          {app.displayName}.
        </p>
      </div>
    </div>
  );
}

const logoStyle: CSSProperties = { borderRadius: scaledRadius(2, 3), objectFit: 'cover', flexShrink: 0 };

function openStyle(disabled: boolean): CSSProperties {
  return {
    display: 'flex',
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    boxSizing: 'border-box',
    marginTop: '1rem',
    padding: '0.875rem 1rem',
    border: 'none',
    borderRadius: RADIUS,
    background: FG,
    color: BG,
    fontFamily: 'inherit',
    fontSize: '0.9375rem',
    fontWeight: 600,
    textDecoration: 'none',
    cursor: disabled ? 'default' : 'pointer',
    opacity: disabled ? 0.6 : 1,
  };
}
