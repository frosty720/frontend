/**
 * @vitest-environment jsdom
 *
 * After an approval the bridge waits until the wallet's own node sees the allowance. It must
 * ask the wallet the user connected, not window.ethereum: with Rabby installed next to
 * MetaMask, Rabby owns window.ethereum and sits on another network.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { encodeAbiParameters, encodeFunctionData, erc20Abi } from 'viem';
import { FakeExtensionWallet } from '../../__tests__/injectedWalletFakes';

const installed: Record<string, FakeExtensionWallet> = {};
vi.mock('thirdweb/wallets', () => ({
	injectedProvider: (walletId: string) => installed[walletId],
}));

import { waitForWalletToSeeApproval } from '../useBridgeTransfer';

const TOKEN = '0x6318EcDbae6B469D39C38949eDC671f4bA8A6172';
const OWNER = '0x1111111111111111111111111111111111111111';
const SPENDER = '0x2222222222222222222222222222222222222222';
const AMOUNT = 5_000_000n;
const approveData = encodeFunctionData({ abi: erc20Abi, functionName: 'approve', args: [SPENDER, AMOUNT] });
const allowanceOf = (value: bigint) => encodeAbiParameters([{ type: 'uint256' }], [value]);

let metamask: FakeExtensionWallet;
let rabby: FakeExtensionWallet;

beforeEach(() => {
	// MetaMask is connected on KalyChain and its node already sees the approval.
	metamask = new FakeExtensionWallet('0xf32', (method) =>
		method === 'eth_call' ? allowanceOf(AMOUNT) : null,
	);
	// Rabby owns window.ethereum on Ethereum, where the token does not exist.
	rabby = new FakeExtensionWallet('0x1', (method) => {
		if (method === 'eth_call') throw new Error('execution reverted');
		return null;
	});
	installed['io.metamask'] = metamask;
	installed['io.rabby'] = rabby;
	(window as unknown as { ethereum: FakeExtensionWallet }).ethereum = rabby;
});

afterEach(() => {
	for (const id of Object.keys(installed)) delete installed[id];
	delete (window as unknown as { ethereum?: FakeExtensionWallet }).ethereum;
});

describe('waitForWalletToSeeApproval', () => {
	it('confirms the approval through the connected MetaMask, never asking Rabby', async () => {
		await expect(waitForWalletToSeeApproval(TOKEN, approveData, OWNER, 'io.metamask')).resolves.toBe(true);
		expect(metamask.calls).toContain('eth_call');
		expect(rabby.calls).toEqual([]);
	});

	it('skips the check for an in-app wallet instead of asking window.ethereum', async () => {
		await expect(waitForWalletToSeeApproval(TOKEN, approveData, OWNER, 'inApp')).resolves.toBe(false);
		expect(rabby.calls).toEqual([]);
	});
});
