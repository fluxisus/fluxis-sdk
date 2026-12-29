import { render, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import bundled from '../src/data/compatible-apps.json';
import { CompatibleApps } from '../src/components/CompatibleApps.js';
import { CompatibleAppsChips } from '../src/components/CompatibleAppsChips.js';
import { CompatibleAppsMarquee } from '../src/components/CompatibleAppsMarquee.js';
import { CompatibleAppsStack } from '../src/components/CompatibleAppsStack.js';
import { PayWithAppButton } from '../src/components/PayWithAppButton.js';
import {
  clearCompatibleAppsCache,
  getBundledCompatibleApps,
  useCompatibleApps,
} from '../src/hooks/useCompatibleApps.js';
import { normalizeCompatibleApp } from '../src/utils/compatibleApps.js';
import type { CompatibleAppRaw } from '../src/types.js';

const TOKEN = 'naspip;fluxis.us;test-token';
const raw = bundled as CompatibleAppRaw[];
const lemonRaw = raw.find((app) => app.name === 'lemon')!;
const all = raw.map(normalizeCompatibleApp);
const lemon = normalizeCompatibleApp(lemonRaw);

beforeEach(() => clearCompatibleAppsCache());
afterEach(() => vi.unstubAllGlobals());

describe('transfer deeplink apps outside the hosted grid', () => {
  it('keeps the right store links for Lemon', () => {
    expect(lemonRaw.google_play_url).toBe('https://play.google.com/store/apps/details?id=com.applemoncash');
    expect(lemonRaw.app_store_url).toBe('https://apps.apple.com/ar/app/lemon-billetera-virtual/id1499421511');
  });

  it('drops Lemon from the bundled list and keeps MetaMask', () => {
    const names = getBundledCompatibleApps().map((app) => app.name);
    expect(names).not.toContain('lemon');
    expect(names).toContain('metamask');
  });

  it('drops Lemon from the remote list', async () => {
    const remote = [{ ...raw[0], name: 'remote' }, lemonRaw];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => remote }));
    const { result } = renderHook(() =>
      useCompatibleApps({ appsUrl: 'https://example.com/apps.json', syncRemote: true }),
    );
    await waitFor(() => expect(result.current.apps.map((app) => app.name)).toEqual(['remote']));
  });

  it.each([
    ['CompatibleApps', (apps?: typeof all) => <CompatibleApps token={TOKEN} apps={apps} forcePlatform="mobile" />],
    ['CompatibleAppsStack', (apps?: typeof all) => <CompatibleAppsStack apps={apps} />],
    ['CompatibleAppsMarquee', (apps?: typeof all) => <CompatibleAppsMarquee apps={apps} />],
    ['CompatibleAppsChips', (apps?: typeof all) => <CompatibleAppsChips apps={apps} />],
  ])('%s does not show Lemon', (_name, ui) => {
    for (const apps of [undefined, all]) {
      const { container, unmount } = render(ui(apps));
      expect(container.innerHTML).toContain('belo');
      expect(container.innerHTML.toLowerCase()).not.toContain('lemon');
      unmount();
    }
  });

  it('PayWithAppButton renders nothing for Lemon', () => {
    const { container } = render(<PayWithAppButton app={lemon} token={TOKEN} />);
    expect(container).toBeEmptyDOMElement();
  });
});
