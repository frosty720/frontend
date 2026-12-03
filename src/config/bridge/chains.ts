// Bridge Chain Configuration - Production Ready Configuration
// This file contains complete chain configurations for bridge operations

import { ChainMap, ChainMetadata, ExplorerFamily } from '@hyperlane-xyz/sdk';
import { ProtocolType } from '@hyperlane-xyz/utils';
import { CHAIN_IDS, KALYCHAIN_EXPLORER_URL, getRpcUrl } from '@/config/chains';

// Complete chain configurations matching production standards
export const bridgeChains: ChainMap<ChainMetadata> = {
  kalychain: {
    protocol: ProtocolType.Ethereum,
    chainId: CHAIN_IDS.KALYCHAIN,
    domainId: CHAIN_IDS.KALYCHAIN,
    name: 'kalychain',
    displayName: 'KalyChain',
    // Relaunched on 3890 with KMT as the native token. Warp routes verified on-chain
    // 2026-08-26 in both directions, with matching decimals on every route.
    nativeToken: { name: 'KalyChain Monetary Token', symbol: 'KMT', decimals: 18 },
    rpcUrls: [{ http: getRpcUrl(CHAIN_IDS.KALYCHAIN) }],
    blockExplorers: [
      {
        name: 'KalyScan',
        url: KALYCHAIN_EXPLORER_URL,
        apiUrl: `${KALYCHAIN_EXPLORER_URL}/api`,
        family: ExplorerFamily.Etherscan,
      },
    ],
    blocks: {
      confirmations: 1,
      reorgPeriod: 1,
      estimateBlockTime: 2,
    },
    logoURI: '/logos/klc.svg',
  },
  arbitrum: {
    protocol: ProtocolType.Ethereum,
    chainId: 42161,
    domainId: 42161,
    name: 'arbitrum',
    displayName: 'Arbitrum One',
    nativeToken: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: [{ http: getRpcUrl(42161) }],
    blockExplorers: [
      {
        name: 'Arbiscan',
        url: 'https://arbiscan.io',
        apiUrl: 'https://api.arbiscan.io/api',
        family: ExplorerFamily.Etherscan,
      },
    ],
    blocks: {
      confirmations: 1,
      reorgPeriod: 1,
      estimateBlockTime: 1,
    },
    logoURI: '/logos/arbitrum.svg',
  },
  bsc: {
    protocol: ProtocolType.Ethereum,
    chainId: 56,
    domainId: 56,
    name: 'bsc',
    displayName: 'BNB Smart Chain',
    nativeToken: { name: 'BNB', symbol: 'BNB', decimals: 18 },
    rpcUrls: [{ http: getRpcUrl(56) }],
    blockExplorers: [
      {
        name: 'BscScan',
        url: 'https://bscscan.com',
        apiUrl: 'https://api.bscscan.com/api',
        family: ExplorerFamily.Etherscan,
      },
    ],
    blocks: {
      confirmations: 1,
      reorgPeriod: 15,
      estimateBlockTime: 3,
    },
    logoURI: '/logos/bnb.svg',
  },
  polygon: {
    protocol: ProtocolType.Ethereum,
    chainId: CHAIN_IDS.POLYGON,
    domainId: CHAIN_IDS.POLYGON,
    name: 'polygon',
    displayName: 'Polygon',
    nativeToken: { name: 'POL', symbol: 'POL', decimals: 18 },
    rpcUrls: [{ http: getRpcUrl(CHAIN_IDS.POLYGON) }],
    blockExplorers: [
      {
        name: 'PolygonScan',
        url: 'https://polygonscan.com',
        apiUrl: 'https://api.polygonscan.com/api',
        family: ExplorerFamily.Etherscan,
      },
    ],
    blocks: {
      confirmations: 1,
      reorgPeriod: 256,
      estimateBlockTime: 2,
    },
    logoURI: '/icons/polygon.png',
  },
  // Base: USDC only, opened 2026-12-02 (kalychain-ops bridge/base-routes.sh; relayer agents-v1.6.0 since 2026-12-03).
  base: {
    protocol: ProtocolType.Ethereum,
    chainId: CHAIN_IDS.BASE,
    domainId: CHAIN_IDS.BASE,
    name: 'base',
    displayName: 'Base',
    nativeToken: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: [{ http: getRpcUrl(CHAIN_IDS.BASE) }],
    blockExplorers: [
      {
        name: 'BaseScan',
        url: 'https://basescan.org',
        apiUrl: 'https://api.etherscan.io/v2/api?chainid=8453',
        family: ExplorerFamily.Etherscan,
      },
    ],
    blocks: {
      confirmations: 1,
      reorgPeriod: 10,
      estimateBlockTime: 2,
    },
    logoURI: '/icons/base.png',
  },
};

export type BridgeChain = ChainMetadata;
