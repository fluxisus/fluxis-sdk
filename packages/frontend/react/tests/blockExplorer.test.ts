import { describe, expect, it } from 'vitest';
import { explorerTokenUrl, explorerTxUrl } from '../src/utils/blockExplorer.js';
import { ARBITRUM_USDC, AVALANCHE_USDC } from './fixtures/arbitrumAvalancheAssets.js';

const TX = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcd';

describe('block explorer URLs', () => {
  it('builds Arbitrum One token and tx links on Arbiscan', () => {
    expect(explorerTokenUrl('arbitrum', ARBITRUM_USDC)).toBe(
      `https://arbiscan.io/token/${ARBITRUM_USDC}`,
    );
    expect(explorerTxUrl('arbitrum', TX)).toBe(`https://arbiscan.io/tx/${TX}`);
  });

  it('builds Avalanche C-Chain token and tx links on Snowtrace', () => {
    expect(explorerTokenUrl('avalanche', AVALANCHE_USDC)).toBe(
      `https://snowtrace.io/token/${AVALANCHE_USDC}`,
    );
    expect(explorerTxUrl('avalanche', TX)).toBe(`https://snowtrace.io/tx/${TX}`);
  });

  it('returns undefined for an unmapped network', () => {
    expect(explorerTokenUrl('solana', 'mint')).toBeUndefined();
    expect(explorerTxUrl('solana', TX)).toBeUndefined();
  });
});
