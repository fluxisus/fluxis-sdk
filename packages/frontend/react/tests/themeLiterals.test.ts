import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..', 'src');

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g;
/** `var(--fluxis-x, #abc)`: the literal is only what shows without a provider. */
const THEME_FALLBACK = /var\(--fluxis-[a-z-]+,\s*#[0-9a-fA-F]{3,8}\)/g;
/** A length or a bare number. `50%` and the `9999px` of a pill are shapes, not sizes. */
const FIXED_CORNER = /borderRadius:\s*(?:'(?!9{3,}px)[0-9.]+(?:rem|px)'|[0-9.]+)\s*[,}]/g;

/**
 * Colors that do not follow the theme on purpose. Each is a surface of its own, so it reads
 * the same on any widget background. Anything painted on that background is not listed here.
 */
const FIXED_COLORS: Record<string, string[]> = {
  // The defaults themselves.
  'theme/theme.ts': ['*'],
  // Inline SVG marks.
  'utils/logo.ts': ['*'],
  // What the QR falls back to when a theme carries no QR colors.
  'components/FluxisQrCode.tsx': ['#19323a', '#ffffff'],
  // Brand colors of networks and tokens, each a dot inside its own pill.
  'components/checkout/ManualTransferContent.tsx': [
    '#7b3fe4', '#0052ff', '#627eea', '#2d374b', '#e84142', '#ff0420',
    '#26a17b', '#2775ca', '#8247e5', '#f5ac37',
  ],
  // White behind third-party app logos, which are drawn for a white background.
  'components/CompatibleAppsStack.tsx': ['#fff'],
  // The knob of the switch.
  'hosted/AssetPicker.tsx': ['#fff'],
  // Wallet avatars (a color with white initials), white behind app logos, WalletConnect blue.
  'hosted/DefiWalletPanel.tsx': [
    '#2563eb', '#7c3aed', '#0891b2', '#059669', '#d97706', '#dc2626', '#fff', '#3b99fc',
  ],
};

/** Corners that are the shape of a logo or a flag, not of a card. */
const FIXED_CORNERS: Record<string, number> = {
  'components/CompatibleAppsMarquee.tsx': 1,
  'components/PayWithAppButton.tsx': 1,
  'components/CompatibleAppsStack.tsx': 3,
  'components/CompatibleAppsChips.tsx': 1,
  'components/CompatibleApps.tsx': 1,
  'hosted/DeeplinkQrCode.tsx': 1,
  'hosted/CefiPaymentPanel.tsx': 1,
  'hosted/DefiWalletPanel.tsx': 2,
  'hosted/CountryFlag.tsx': 2,
};

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

const files = sourceFiles(SRC).map((path) => ({
  name: relative(SRC, path).split('\\').join('/'),
  lines: readFileSync(path, 'utf-8').split('\n'),
}));

describe('colors and corners in the components', () => {
  it('take every color from the theme, except the listed fixed surfaces', () => {
    const offenders: string[] = [];

    for (const file of files) {
      const allowed = FIXED_COLORS[file.name] ?? [];
      if (allowed.includes('*')) continue;

      file.lines.forEach((line, index) => {
        // A shadow is black at low opacity on any theme.
        if (line.includes('boxShadow')) return;
        const literals = line.replace(THEME_FALLBACK, '').match(COLOR_LITERAL) ?? [];
        for (const literal of literals) {
          if (!allowed.includes(literal.toLowerCase())) {
            offenders.push(`${file.name}:${index + 1} ${literal}`);
          }
        }
      });
    }

    expect(offenders).toEqual([]);
  });

  it('size every card, panel and button corner against the theme radius', () => {
    const counts: Record<string, number> = {};

    for (const file of files) {
      const found = file.lines.join('\n').match(FIXED_CORNER)?.length ?? 0;
      if (found > 0) counts[file.name] = found;
    }

    expect(counts).toEqual(FIXED_CORNERS);
  });
});
