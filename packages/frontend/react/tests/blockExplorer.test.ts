import { describe, expect, it } from 'vitest';
import { explorerTokenUrl, explorerTxUrl } from '../src/utils/blockExplorer.js';

const TX = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcd';

describe('block explorer URLs', () => {
  it('builds Arbitrum One token and tx links on Arbiscan', () => {
    expect(explorerTokenUrl('arbitrum', '0xaf88d065e77c8cC2239327C5EDb3A432268e5831')).toBe(
      'https://arbiscan.io/token/0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    );
    expect(explorerTxUrl('arbitrum', TX)).toBe(`https://arbiscan.io/tx/${TX}`);
  });

  it('builds Avalanche C-Chain token and tx links on Snowtrace', () => {
    expect(explorerTokenUrl('avalanche', '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E')).toBe(
      'https://snowtrace.io/token/0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
    );
    expect(explorerTxUrl('avalanche', TX)).toBe(`https://snowtrace.io/tx/${TX}`);
  });

  it('returns undefined for an unmapped network', () => {
    expect(explorerTokenUrl('solana', 'mint')).toBeUndefined();
    expect(explorerTxUrl('solana', TX)).toBeUndefined();
  });
});
