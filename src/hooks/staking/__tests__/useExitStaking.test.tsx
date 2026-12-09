/**
 * @vitest-environment jsdom
 *
 * Exit must never call KalyStaking.exit(): exit() has no updateReward modifier, so it pays only the reward
 * already checkpointed and the reward accrued since is lost for good. Exit is withdraw(staked), which
 * checkpoints, then claimReward() once the withdrawal has succeeded.
 */
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { encodeFunctionData } from 'viem';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { DictionaryProvider } from '@/i18n/DictionaryProvider';
import en from '@/i18n/dictionaries/en';
import { STAKING_CONTRACT } from '@/config/contracts/staking';

const order: string[] = [];
const signTransaction = vi.fn(async (tx: { data: string }) => {
	order.push(`send:${tx.data.slice(0, 10)}`);
	return tx.data.startsWith(WITHDRAW_SELECTOR) ? '0xwithdrawhash' : '0xclaimhash';
});
let receiptStatus: 'success' | 'reverted' = 'success';
const waitForTransactionReceipt = vi.fn(async ({ hash }: { hash: string }) => {
	order.push(`wait:${hash}`);
	return { status: receiptStatus };
});
const toast = { success: vi.fn(), error: vi.fn() };

vi.mock('@/hooks/useWallet', () => ({ useWallet: () => ({ signTransaction, address: '0xabc' }) }));
vi.mock('wagmi', () => ({ usePublicClient: () => ({ waitForTransactionReceipt }) }));
vi.mock('@/components/ui/toast', () => ({ useToast: () => toast }));

const WITHDRAW_SELECTOR = encodeFunctionData({ abi: STAKING_CONTRACT.abi, functionName: 'withdraw', args: [1n] }).slice(0, 10);
const CLAIM_DATA = encodeFunctionData({ abi: STAKING_CONTRACT.abi, functionName: 'claimReward', args: [] });
const EXIT_DATA = encodeFunctionData({ abi: STAKING_CONTRACT.abi, functionName: 'exit', args: [] });

import { useExitStaking } from '../useStakingActions';

const wrapper = ({ children }: { children: React.ReactNode }) => (
	<DictionaryProvider dict={en} locale="en">
		{children}
	</DictionaryProvider>
);

describe('useExitStaking', () => {
	beforeEach(() => {
		order.length = 0;
		receiptStatus = 'success';
		signTransaction.mockClear();
		waitForTransactionReceipt.mockClear();
		toast.success.mockClear();
		toast.error.mockClear();
	});

	it('withdraws the whole stake, waits for it, then claims, and never calls exit()', async () => {
		const staked = 5150n * 10n ** 18n;
		const { result } = renderHook(() => useExitStaking(), { wrapper });
		let hashes: readonly string[] = [];
		await act(async () => {
			hashes = await result.current.exitStaking(staked);
		});

		expect(signTransaction).toHaveBeenCalledTimes(2);
		const [withdrawTx] = signTransaction.mock.calls[0];
		const [claimTx] = signTransaction.mock.calls[1];
		expect(withdrawTx).toEqual({
			to: STAKING_CONTRACT.address,
			value: 0n,
			data: encodeFunctionData({ abi: STAKING_CONTRACT.abi, functionName: 'withdraw', args: [staked] }),
		});
		expect(claimTx).toEqual({ to: STAKING_CONTRACT.address, value: 0n, data: CLAIM_DATA });
		expect(signTransaction.mock.calls.some(([tx]) => tx.data === EXIT_DATA)).toBe(false);
		expect(order).toEqual([`send:${WITHDRAW_SELECTOR}`, 'wait:0xwithdrawhash', `send:${CLAIM_DATA.slice(0, 10)}`]);
		expect(hashes).toEqual(['0xwithdrawhash', '0xclaimhash']);
		expect(toast.success).toHaveBeenCalledWith(en.stake.toastExitSent, en.stake.toastExitSentBody);
	});

	it('does not claim when the withdrawal reverts', async () => {
		receiptStatus = 'reverted';
		const { result } = renderHook(() => useExitStaking(), { wrapper });
		await act(async () => {
			await expect(result.current.exitStaking(10n ** 18n)).rejects.toThrow();
		});
		expect(signTransaction).toHaveBeenCalledTimes(1);
		expect(toast.error).toHaveBeenCalledWith(en.stake.toastExitFailed, expect.any(String));
	});

	it('sends nothing when there is nothing staked', async () => {
		const { result } = renderHook(() => useExitStaking(), { wrapper });
		await act(async () => {
			await expect(result.current.exitStaking(0n)).rejects.toThrow();
		});
		expect(signTransaction).not.toHaveBeenCalled();
	});
});
