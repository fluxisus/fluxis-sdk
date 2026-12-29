import { describe, expect, it } from 'vitest';
import { chainForNetwork } from '../src/chains.js';

const NATIVE_STABLES = [
  {
    network: 'arbitrum',
    symbol: 'USDC',
    address: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
  },
  {
    network: 'arbitrum',
    symbol: 'USDT',
    address: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
  },
  {
    network: 'avalanche',
    symbol: 'USDC',
    address: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
  },
  {
    network: 'avalanche',
    symbol: 'USDT',
    address: '0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7',
  },
] as const;

async function jsonRpc(rpcUrl: string, method: string, params: unknown[]): Promise<string> {
  const response = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!response.ok) {
    throw new Error(`RPC ${method} failed (${response.status})`);
  }
  const body = (await response.json()) as { result?: string; error?: { message?: string } };
  if (body.error) throw new Error(body.error.message ?? `RPC error calling ${method}`);
  if (typeof body.result !== 'string') throw new Error(`RPC call ${method} returned no result`);
  return body.result;
}

describe('live Arbitrum One and Avalanche C-Chain', () => {
  it.each(['arbitrum', 'avalanche'] as const)(
    'answers eth_chainId on the registered %s RPC',
    async (network) => {
      const chain = chainForNetwork(network);
      expect(chain).toBeDefined();
      const chainIdHex = await jsonRpc(chain!.rpcUrls[0]!, 'eth_chainId', []);
      expect(Number.parseInt(chainIdHex, 16)).toBe(chain!.chainId);
    },
    20_000,
  );

  it.each(NATIVE_STABLES)(
    'finds native $symbol on $network with 6 decimals',
    async ({ network, address }) => {
      const chain = chainForNetwork(network);
      expect(chain).toBeDefined();
      const rpcUrl = chain!.rpcUrls[0]!;
      const code = await jsonRpc(rpcUrl, 'eth_getCode', [address, 'latest']);
      expect(code.length).toBeGreaterThan(2);

      const decimalsHex = await jsonRpc(rpcUrl, 'eth_call', [
        { to: address, data: '0x313ce567' },
        'latest',
      ]);
      expect(Number.parseInt(decimalsHex, 16)).toBe(6);
    },
    20_000,
  );
});
