import { injectedProvider, type WalletId } from 'thirdweb/wallets';

// thirdweb types this with its own bundled viem, which does not match ours.
export type InjectedWalletProvider = NonNullable<ReturnType<typeof injectedProvider>>;

/**
 * The browser-extension provider the connected wallet actually signs with.
 *
 * thirdweb connects an extension wallet through EIP-6963, looking it up by its wallet id
 * (rdns, e.g. `io.metamask`), so this is the same provider it signs with. `window.ethereum`
 * is not: with several extensions installed (Rabby, Phantom, MetaMask) whichever one claimed
 * it answers, and its network can differ from the connected wallet's.
 *
 * Returns undefined for wallets with no extension provider (in-app, WalletConnect).
 */
export function getConnectedInjectedProvider(walletId: string | undefined): InjectedWalletProvider | undefined {
	if (!walletId) return undefined;
	return injectedProvider(walletId as WalletId);
}
