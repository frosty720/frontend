'use client';

import { useEffect, useState } from 'react';
import { getConnectedInjectedProvider } from '@/lib/walletProvider';

/**
 * The live network of the connected extension wallet, read from that wallet's own provider
 * and updated on every chainChanged event. Undefined when the wallet has no extension
 * provider (in-app, WalletConnect) or before the first answer.
 */
export function useInjectedChainId(walletId: string | undefined): number | undefined {
	const [chainId, setChainId] = useState<number | undefined>(undefined);

	useEffect(() => {
		setChainId(undefined);
		const provider = getConnectedInjectedProvider(walletId);
		if (!provider) return;

		let active = true;
		const read = () => {
			provider.request({ method: 'eth_chainId' })
				.then((hex) => {
					if (active) setChainId(parseInt(hex, 16));
				})
				.catch(() => {});
		};
		read();
		provider.on('chainChanged', read);
		return () => {
			active = false;
			provider.removeListener('chainChanged', read);
		};
	}, [walletId]);

	return chainId;
}
