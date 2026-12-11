import { QRCodeSVG } from 'qrcode.react';
import { useFluxisTheme } from '../../theme/useFluxisTheme.js';

function normalizeHex(color: string): string {
  const value = color.trim().toLowerCase();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(value);
  return short ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}` : value;
}

/** QR of a plain wallet address, in the QR colors of the theme. */
export function AddressQrCode({ value, size }: { value: string; size: number }) {
  const theme = useFluxisTheme();
  // The code is drawn straight on the widget background. When that is not the QR's own
  // background it needs its quiet zone, or a camera cannot find its edges.
  const quietZone = normalizeHex(theme.qrBg) === normalizeHex(theme.colorBg) ? 0 : 2;

  return (
    <QRCodeSVG
      value={value}
      size={size}
      level="M"
      marginSize={quietZone}
      fgColor={theme.qrFg}
      bgColor={theme.qrBg}
    />
  );
}
