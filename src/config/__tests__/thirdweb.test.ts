import { describe, it, expect, vi, beforeAll } from 'vitest'

// Set env var before importing the module
beforeAll(() => {
  process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID = 'test-client-id'
})

// Dynamic imports after env is set
async function getThirdwebConfig() {
  // Clear module cache to pick up env var
  vi.resetModules()
  return import('../thirdweb')
}

describe('Thirdweb Configuration', () => {
  describe('chain definitions', () => {
    it('should define all chains with correct IDs', async () => {
      const {
        twKalychain, twArbitrum, twBsc, twPolygon, twBase, twRobinhood,
        thirdwebChains,
      } = await getThirdwebConfig()

      expect(twKalychain.id).toBe(3890)
      expect(twArbitrum.id).toBe(42161)
      expect(twBsc.id).toBe(56)
      expect(twPolygon.id).toBe(137)
      expect(twBase.id).toBe(8453)
      expect(twRobinhood.id).toBe(4663)

      expect(thirdwebChains).toHaveLength(6)
      const chainIds = thirdwebChains.map(c => c.id)
      expect(chainIds).toEqual([3890, 42161, 56, 137, 8453, 4663])
    })

    // Regression: thirdweb resolves chain metadata from its public registry, which does not
    // know 3890. Without an explicit name the wallet details modal rendered "Unknown chain #3890".
    it('names KalyChain explicitly so thirdweb never falls back to "Unknown chain"', async () => {
      const { twKalychain } = await getThirdwebConfig()

      expect(twKalychain.name).toBe('KalyChain')
      expect(twKalychain.nativeCurrency?.symbol).toBe('KMT')
      expect(twKalychain.blockExplorers?.[0]?.name).toBe('KalyScan')
      // explorer host is env-driven (NEXT_PUBLIC_KALYCHAIN_EXPLORER_URL); only its presence is asserted
      expect(twKalychain.blockExplorers?.[0]?.url).toMatch(/^https:\/\//)
    })

    // Regression: the registry's Robinhood icon is a near-black feather (invisible on the dark UI, and
    // broken for some users). thirdweb only loads an absolute http(s) icon, and the file must ship.
    it('gives Robinhood Chain our bundled bright logo, at an absolute URL thirdweb will load', async () => {
      const { twRobinhood } = await getThirdwebConfig()
      const { existsSync } = await import('node:fs')
      const path = await import('node:path')

      expect(twRobinhood.icon?.url).toBe('https://app.kalyswap.io/icons/robinhood.png')
      expect(existsSync(path.join(process.cwd(), 'public', 'icons', 'robinhood.png'))).toBe(true)
    })
  })

  describe('wallet configuration', () => {
    it('should define in-app wallet and external wallets', async () => {
      const { kalyswapInAppWallet, externalWallets, allWallets } = await getThirdwebConfig()

      expect(kalyswapInAppWallet).toBeDefined()
      expect(externalWallets).toHaveLength(4)
      // allWallets = 1 inApp + 4 external + 1 walletConnect
      expect(allWallets).toHaveLength(6)
      expect(allWallets[0]).toBe(kalyswapInAppWallet)
    })
  })

  describe('client', () => {
    it('should create thirdweb client with client ID', async () => {
      const { thirdwebClient } = await getThirdwebConfig()

      expect(thirdwebClient).toBeDefined()
      expect(thirdwebClient.clientId).toBe('test-client-id')
    })
  })
})
