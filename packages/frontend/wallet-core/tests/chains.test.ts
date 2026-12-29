import { describe, expect, it } from 'vitest';
import { EVM_CHAINS, chainForNetwork, eip155CaipChainId, toHexChainId } from '../src/chains.js';

describe('chainForNetwork', () => {
  it('resolves known networks used by manual_transfer.network / unique_asset_ids.json', () => {
    expect(chainForNetwork('polygon')?.chainId).toBe(137);
    expect(chainForNetwork('base')?.chainId).toBe(8453);
    expect(chainForNetwork('arbitrum')?.chainId).toBe(42161);
    expect(chainForNetwork('avalanche')?.chainId).toBe(43114);
  });

  it('returns undefined for an unmapped network', () => {
    expect(chainForNetwork('solana')).toBeUndefined();
  });

  it('exposes explorer, RPC, and native currency for Arbitrum One and Avalanche C-Chain', () => {
    expect(EVM_CHAINS.arbitrum).toMatchObject({
      network: 'arbitrum',
      chainId: 42161,
      chainName: 'Arbitrum One',
      rpcUrls: ['https://arb1.arbitrum.io/rpc'],
      nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
      blockExplorerUrls: ['https://arbiscan.io'],
    });
    expect(EVM_CHAINS.avalanche).toMatchObject({
      network: 'avalanche',
      chainId: 43114,
      chainName: 'Avalanche C-Chain',
      rpcUrls: ['https://avalanche-c-chain-rpc.publicnode.com'],
      nativeCurrency: { name: 'AVAX', symbol: 'AVAX', decimals: 18 },
      blockExplorerUrls: ['https://snowtrace.io'],
    });
  });
});

describe('toHexChainId / eip155CaipChainId', () => {
  it('formats chain ids consistently', () => {
    expect(toHexChainId(137)).toBe('0x89');
    expect(eip155CaipChainId(137)).toBe('eip155:137');
    expect(toHexChainId(42161)).toBe('0xa4b1');
    expect(eip155CaipChainId(42161)).toBe('eip155:42161');
    expect(toHexChainId(43114)).toBe('0xa86a');
    expect(eip155CaipChainId(43114)).toBe('eip155:43114');
  });
});
