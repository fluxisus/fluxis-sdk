import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StepIndicator } from '../components/checkout/StepIndicator.js';
import type { CheckoutPaymentOption, ManualTransferData } from '../types.js';
import { CountryFlag } from './CountryFlag.js';
import { CardLogo, SelectableCardList } from './SelectableCardList.js';
import { scaledRadius } from '../theme/css.js';
import { useUniqueAssets } from './useUniqueAssets.js';
import {
  findAsset,
  networksForSymbol,
  resolvePayableAssets,
  tokensByCountry,
  uniqueTokens,
  type UniqueToken,
} from './uniqueAssets.js';

type FlowStep = 'token' | 'network' | 'pay';

export interface AssetPickerProps {
  assetsUrl?: string;
  paymentOptions?: CheckoutPaymentOption[];
  /** Only used to decide whether to start straight on the pay step (already resolved). */
  manualTransfer?: ManualTransferData;
  onSelectAsset?: (assetId: string) => Promise<void>;
  /**
   * The host reports that the asset of `manualTransfer` can no longer be changed. The picker
   * stays on the pay step, the token and network steps stop being buttons, and a note says why.
   * Ignored until there is a transfer with an address: before that there is nothing to keep.
   */
  locked?: boolean;
  /** Rendered for the pay step, once an asset is picked (or from the start, if `manualTransfer` is
   * already resolved). The picker doesn't know or care what "paying" looks like for the caller —
   * `ManualPaymentFlow` shows a copy/paste box, `ConnectedWalletPanel` shows a loading row. */
  renderPay: () => ReactNode;
}

export const LOCKED_ASSET_MESSAGE =
  'Este pago ya tiene una dirección asignada y no se puede cambiar de token. Pagá con el token indicado o esperá a que venza para elegir otro.';

/** Why the token and network cannot be changed, for a session the host reports as locked. */
export function LockedAssetNote() {
  return (
    <p
      role="status"
      style={{
        margin: '0.75rem 0 0',
        padding: '0.625rem 0.75rem',
        border: '1px solid var(--fluxis-color-border, #e2e8f0)',
        borderRadius: scaledRadius(2, 3),
        fontSize: '0.8125rem',
        lineHeight: 1.4,
        color: 'var(--fluxis-color-muted, #64748b)',
      }}
    >
      {LOCKED_ASSET_MESSAGE}
    </p>
  );
}

export function instructionStyle(extra?: Record<string, string | number>) {
  return {
    margin: '0 0 0.75rem',
    fontSize: '0.875rem',
    fontWeight: 500,
    color: 'var(--fluxis-color-fg, #0f172a)',
    ...extra,
  };
}

function GroupByCountrySwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        fontSize: '0.8125rem',
        color: 'var(--fluxis-color-fg, #0f172a)',
        cursor: 'pointer',
        userSelect: 'none',
      }}
    >
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label="Agrupar por país"
        onClick={() => onChange(!checked)}
        style={{
          width: '2.25rem',
          height: '1.25rem',
          borderRadius: '9999px',
          border: 'none',
          padding: 0,
          background: checked ? 'var(--fluxis-color-primary, #2563eb)' : 'var(--fluxis-color-border, #e2e8f0)',
          cursor: 'pointer',
          position: 'relative',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: '0.125rem',
            left: checked ? '1.125rem' : '0.125rem',
            width: '1rem',
            height: '1rem',
            borderRadius: '50%',
            background: '#fff',
            boxShadow: '0 1px 2px rgba(15, 23, 42, 0.2)',
            transition: 'left 0.15s ease',
          }}
        />
      </button>
      Agrupar por país
    </label>
  );
}

/**
 * Token → network selection: "Elegí el token" then "Elegí la red" (with a country-grouping
 * switch), rendered under a shared `StepIndicator`. Owns catalog resolution and the picking state
 * machine so callers don't have to — used by both `ManualPaymentFlow` (manual copy/paste flow) and
 * `ConnectedWalletPanel`'s fallback (connected wallet, no balance match to auto-pick from).
 */
export function AssetPicker({
  assetsUrl,
  paymentOptions,
  manualTransfer,
  onSelectAsset,
  locked,
  renderPay,
}: AssetPickerProps) {
  const { assets: catalog, loading } = useUniqueAssets({ assetsUrl });
  const assets = useMemo(
    () => resolvePayableAssets(catalog, paymentOptions, manualTransfer),
    [catalog, paymentOptions, manualTransfer],
  );
  const tokens = useMemo(() => uniqueTokens(assets), [assets]);
  const countries = useMemo(() => tokensByCountry(tokens), [tokens]);

  const [step, setStep] = useState<FlowStep>(manualTransfer?.wallet_address ? 'pay' : 'token');
  const [groupByCountry, setGroupByCountry] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(manualTransfer?.crypto_asset ?? null);
  const [selectedNetwork, setSelectedNetwork] = useState<string | null>(manualTransfer?.network ?? null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState(false);

  // A transfer can also arrive from outside this picker, e.g. when a wallet app selects the asset.
  const hasTransfer = Boolean(manualTransfer?.wallet_address);
  const hadTransferRef = useRef(hasTransfer);
  useEffect(() => {
    if (hasTransfer && !hadTransferRef.current) setStep('pay');
    hadTransferRef.current = hasTransfer;
  }, [hasTransfer]);

  const isLocked = Boolean(locked && manualTransfer?.wallet_address);
  const shownStep: FlowStep = isLocked ? 'pay' : step;

  // On the pay step the transfer is what gets paid, whatever was tapped to get there. A host
  // may keep the asset the session already had, so the steps above read it from the transfer
  // rather than from the taps: otherwise they name one asset over the address of another.
  const transferToPay = shownStep === 'pay' && manualTransfer?.wallet_address ? manualTransfer : undefined;
  const shownSymbol = transferToPay?.crypto_asset ?? selectedSymbol;
  const shownNetwork = transferToPay?.network ?? selectedNetwork;

  const selectedToken = tokens.find((token) => token.symbol === shownSymbol);
  const networks = shownSymbol ? networksForSymbol(assets, shownSymbol) : [];
  const selectedNetworkMeta = networks.find((item) => item.network === shownNetwork);
  const selectedAsset =
    shownSymbol && shownNetwork ? findAsset(assets, shownSymbol, shownNetwork) : undefined;

  const tokenLogoUrl = selectedToken?.imageUrl || selectedAsset?.token_image_url || undefined;
  const networkLogoUrl = selectedNetworkMeta?.imageUrl || selectedAsset?.network_image_url || undefined;

  const goToToken = () => {
    if (tokens.length <= 1) return;
    setStep('token');
    setSelectedNetwork(null);
    setError(false);
  };

  const goToNetwork = () => {
    if (!shownSymbol || tokens.length <= 1) return;
    // Leaving the pay step: the networks to offer are those of the token being paid.
    setSelectedSymbol(shownSymbol);
    setStep('network');
    setError(false);
  };

  function handleToggleGroup(next: boolean) {
    setGroupByCountry(next);
    if (!next) setSelectedCountry(null);
  }

  function handleSelectToken(token: UniqueToken) {
    setSelectedSymbol(token.symbol);
    setSelectedNetwork(null);
    setError(false);
    setStep('network');
  }

  async function handleSelectNetwork(network: string) {
    const asset = selectedSymbol ? findAsset(assets, selectedSymbol, network) : undefined;
    if (!asset?.unique_asset_id || !onSelectAsset || pendingId) return;

    setSelectedNetwork(network);
    setError(false);
    setPendingId(asset.unique_asset_id);
    try {
      await onSelectAsset(asset.unique_asset_id);
      setStep('pay');
    } catch {
      setError(true);
    } finally {
      setPendingId(null);
    }
  }

  const countryTokens = selectedCountry
    ? (countries.find((country) => country.code === selectedCountry)?.tokens ?? [])
    : [];

  const tokenItems = (groupByCountry && !selectedCountry ? [] : groupByCountry ? countryTokens : tokens).map(
    (token) => ({
      id: token.symbol,
      label: token.symbol,
      image: <CardLogo src={token.imageUrl} alt={token.symbol} />,
    }),
  );

  const countryItems = countries.map((country) => ({
    id: country.code,
    label: country.name,
    image: <CountryFlag country={country.code} />,
  }));

  const networkItems = networks.map((item) => ({
    id: item.network,
    label: item.networkName,
    image: <CardLogo src={item.imageUrl} alt={item.networkName} />,
  }));

  const activeStep = shownStep === 'token' ? 0 : shownStep === 'network' ? 1 : 2;

  return (
    <div style={{ padding: '0.875rem 1rem 1rem' }}>
      <div style={{ marginBottom: '1rem' }}>
        <StepIndicator
          steps={[
            {
              label: 'Stablecoin',
              logoUrl: tokenLogoUrl,
              onClick: isLocked ? undefined : () => goToToken(),
            },
            {
              label: 'Red',
              logoUrl: networkLogoUrl,
              onClick: isLocked ? undefined : () => goToNetwork(),
            },
            { label: 'Pagar' },
          ]}
          activeStep={activeStep}
        />
      </div>

      {shownStep === 'token' && (
        <>
          <p style={instructionStyle()}>
            {groupByCountry && selectedCountry
              ? `Elegí el token disponible en ${countries.find((c) => c.code === selectedCountry)?.name ?? selectedCountry}.`
              : groupByCountry
                ? 'Elegí el país.'
                : 'Elegí el token con el que vas a pagar.'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '-0.25rem 0 0.75rem' }}>
            <GroupByCountrySwitch checked={groupByCountry} onChange={handleToggleGroup} />
          </div>

          {groupByCountry && selectedCountry ? (
            <button
              type="button"
              onClick={() => setSelectedCountry(null)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375rem',
                margin: '0 0 0.75rem',
                padding: 0,
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                font: 'inherit',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: 'var(--fluxis-color-primary, #2563eb)',
              }}
            >
              ← {countries.find((c) => c.code === selectedCountry)?.name ?? selectedCountry}
            </button>
          ) : null}

          {loading && tokens.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--fluxis-color-muted, #64748b)' }}>
              Cargando tokens…
            </p>
          ) : groupByCountry && !selectedCountry ? (
            <SelectableCardList items={countryItems} onSelect={setSelectedCountry} />
          ) : (
            <SelectableCardList
              items={tokenItems}
              onSelect={(symbol) => {
                const token = tokens.find((item) => item.symbol === symbol);
                if (token) handleSelectToken(token);
              }}
            />
          )}
        </>
      )}

      {shownStep === 'network' && (
        <>
          <p style={instructionStyle()}>
            Seleccioná la red en la que tenés fondos para pagar con {selectedSymbol}.
          </p>
          <SelectableCardList
            items={networkItems}
            onSelect={handleSelectNetwork}
            disabled={pendingId != null}
            pendingId={
              pendingId
                ? networks.find((item) => item.asset.unique_asset_id === pendingId)?.network
                : null
            }
          />
        </>
      )}

      {shownStep === 'pay' && renderPay()}
      {isLocked && <LockedAssetNote />}

      {error && (
        <p
          style={{
            margin: '0.75rem 0 0',
            fontSize: '0.8125rem',
            color: 'var(--fluxis-color-danger, #dc2626)',
            textAlign: 'center',
          }}
        >
          No pudimos procesar tu selección. Intentá de nuevo.
        </p>
      )}
    </div>
  );
}
