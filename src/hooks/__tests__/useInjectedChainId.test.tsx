/**
 * @vitest-environment jsdom
 *
 * The swap page's "wrong network" check must read the network of the wallet the user
 * connected, not window.ethereum. Seen 2026-12-17: Rabby owned window.ethereum on
 * Ethereum (0x1) while the connected MetaMask was on KalyChain (0xf32), and the swap was
 * blocked with "Your wallet is on chain 1".
 */
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeExtensionWallet } from './injectedWalletFakes';

// thirdweb only builds its EIP-6963 list in a real browser, so stand in for it: each
// installed extension is found by its wallet id (rdns), as thirdweb does.
const installed: Record<string, FakeExtensionWallet> = {};
vi.mock('thirdweb/wallets', () => ({
	injectedProvider: (walletId: string) => installed[walletId],
}));

import { useInjectedChainId } from '../useInjectedChainId';

let metamask: FakeExtensionWallet;
let rabby: FakeExtensionWallet;

beforeEach(() => {
	metamask = new FakeExtensionWallet('0xf32');
	rabby = new FakeExtensionWallet('0x1');
	installed['io.metamask'] = metamask;
	installed['io.rabby'] = rabby;
	(window as unknown as { ethereum: FakeExtensionWallet }).ethereum = rabby;
});

afterEach(() => {
	cleanup();
	for (const id of Object.keys(installed)) delete installed[id];
	delete (window as unknown as { ethereum?: FakeExtensionWallet }).ethereum;
});

describe('useInjectedChainId', () => {
	it('reads the connected MetaMask, not the Rabby that owns window.ethereum', async () => {
		const { result } = renderHook(() => useInjectedChainId('io.metamask'));
		await waitFor(() => expect(result.current).toBe(3890));
		expect(rabby.calls).toEqual([]);
	});

	it('follows the connected wallet when the user switches its network', async () => {
		const { result } = renderHook(() => useInjectedChainId('io.metamask'));
		await waitFor(() => expect(result.current).toBe(3890));

		act(() => metamask.switchTo('0xa4b1'));
		await waitFor(() => expect(result.current).toBe(42161));

		act(() => rabby.switchTo('0x89'));
		await new Promise((resolve) => setTimeout(resolve, 20));
		expect(result.current).toBe(42161);
	});

	it('moves to the new wallet when the user connects a different one', async () => {
		const { result, rerender } = renderHook(({ id }) => useInjectedChainId(id), {
			initialProps: { id: 'io.metamask' as string | undefined },
		});
		await waitFor(() => expect(result.current).toBe(3890));

		rerender({ id: 'io.rabby' });
		await waitFor(() => expect(result.current).toBe(1));
		expect(metamask.listenerCount('chainChanged')).toBe(0);
	});

	it('has no extension network for an in-app wallet, even with window.ethereum present', async () => {
		const { result } = renderHook(() => useInjectedChainId('inApp'));
		await new Promise((resolve) => setTimeout(resolve, 20));
		expect(result.current).toBeUndefined();
		expect(rabby.calls).toEqual([]);
	});

	it('stops listening when the page unmounts', async () => {
		const { result, unmount } = renderHook(() => useInjectedChainId('io.metamask'));
		await waitFor(() => expect(result.current).toBe(3890));
		expect(metamask.listenerCount('chainChanged')).toBe(1);

		unmount();
		expect(metamask.listenerCount('chainChanged')).toBe(0);
	});
});
