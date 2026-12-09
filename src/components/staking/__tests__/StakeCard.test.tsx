/**
 * @vitest-environment jsdom
 *
 * The rebuilt staking card must drive the SAME staking actions as before: stake the typed amount,
 * withdraw from the staked side, MAX fills the right balance, and a failed validation never sends.
 */
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import React from 'react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { DictionaryProvider } from '@/i18n/DictionaryProvider';
import en from '@/i18n/dictionaries/en';
import fr from '@/i18n/dictionaries/fr';

const stakeKLC = vi.fn(async () => undefined);
const withdrawKLC = vi.fn(async () => undefined);
const toast = { success: vi.fn(), error: vi.fn() };
let connected = true;
let validStake: { isValid: boolean; error?: string; errorCode?: 'amountRequired' | 'invalidAmount' | 'insufficientBalance' } = { isValid: true, error: '' };
let hasStaked = true;
let paused = false;

vi.mock('@/hooks/useWallet', () => ({ useWallet: () => ({ address: connected ? '0xabc' : undefined, isConnected: connected }) }));
vi.mock('@/components/ui/toast', () => ({ useToast: () => toast }));
vi.mock('@/components/wallet/ClientOnlyConnectWallet', () => ({ ClientOnlyConnectWallet: () => <button>connect-stub</button> }));
vi.mock('@/hooks/staking', () => ({
	useStakingBalances: () => ({
		klcBalanceFormatted: '320',
		stakedBalanceFormatted: '9000',
		validateStake: () => validStake,
		validateWithdraw: () => ({ isValid: true, error: '' }),
		hasStakedBalance: hasStaked,
		isPaused: paused,
		isLoading: false,
	}),
	useStakingActions: () => ({ stakeKLC, withdrawKLC }),
}));

import StakeCard from '../StakeCard';

function renderCard() {
	render(
		<DictionaryProvider dict={en} locale="en">
			<StakeCard />
		</DictionaryProvider>,
	);
}

describe('StakeCard', () => {
	beforeEach(() => {
		connected = true;
		validStake = { isValid: true, error: '' };
		hasStaked = true;
		paused = false;
		stakeKLC.mockClear();
		withdrawKLC.mockClear();
		toast.success.mockClear();
		toast.error.mockClear();
	});
	afterEach(cleanup);

	it('stakes the typed amount through the existing staking action', async () => {
		renderCard();
		fireEvent.change(screen.getByLabelText(en.stake.amountStake), { target: { value: '12.5' } });
		fireEvent.click(screen.getByRole('button', { name: en.stake.btnStake }));
		await waitFor(() => expect(stakeKLC).toHaveBeenCalledWith('12.5'));
		expect(withdrawKLC).not.toHaveBeenCalled();
	});

	it('MAX fills the wallet balance when staking and the staked balance when withdrawing', () => {
		renderCard();
		fireEvent.click(screen.getByRole('button', { name: en.stake.max }));
		expect((screen.getByLabelText(en.stake.amountStake) as HTMLInputElement).value).toBe('320');
		fireEvent.click(screen.getByRole('tab', { name: en.stake.tabWithdraw }));
		fireEvent.click(screen.getByRole('button', { name: en.stake.max }));
		expect((screen.getByLabelText(en.stake.amountWithdraw) as HTMLInputElement).value).toBe('9000');
	});

	it('withdraws from the withdraw tab', async () => {
		renderCard();
		fireEvent.click(screen.getByRole('tab', { name: en.stake.tabWithdraw }));
		fireEvent.change(screen.getByLabelText(en.stake.amountWithdraw), { target: { value: '100' } });
		fireEvent.click(screen.getByRole('button', { name: en.stake.btnWithdraw }));
		await waitFor(() => expect(withdrawKLC).toHaveBeenCalledWith('100'));
	});

	it('never sends a transaction when validation fails', () => {
		validStake = { isValid: false, error: 'Insufficient balance', errorCode: 'insufficientBalance' };
		renderCard();
		fireEvent.change(screen.getByLabelText(en.stake.amountStake), { target: { value: '99999' } });
		fireEvent.click(screen.getByRole('button', { name: en.stake.btnStake }));
		expect(stakeKLC).not.toHaveBeenCalled();
		expect(toast.error).toHaveBeenCalledWith(en.stake.toastInvalid, en.errors.insufficientBalance);
	});

	it('disables Withdraw with nothing staked, and offers Connect when no wallet is connected', () => {
		hasStaked = false;
		renderCard();
		expect((screen.getByRole('tab', { name: en.stake.tabWithdraw }) as HTMLButtonElement).disabled).toBe(true);
		cleanup();
		connected = false;
		renderCard();
		expect(screen.getByText('connect-stub')).toBeTruthy();
		expect(screen.queryByRole('button', { name: en.stake.btnStake })).toBeNull();
	});

	it('keeps a comma on the English page so validation rejects "1,000" instead of guessing', () => {
		renderCard();
		fireEvent.change(screen.getByLabelText(en.stake.amountStake), { target: { value: '1,000' } });
		expect((screen.getByLabelText(en.stake.amountStake) as HTMLInputElement).value).toBe('1,000');
	});

	it('reads "1,5" as 1.5 KMT on the French page, not 15', async () => {
		render(
			<DictionaryProvider dict={fr} locale="fr">
				<StakeCard />
			</DictionaryProvider>,
		);
		fireEvent.change(screen.getByLabelText(fr.stake.amountStake), { target: { value: '1,5' } });
		expect((screen.getByLabelText(fr.stake.amountStake) as HTMLInputElement).value).toBe('1.5');
		fireEvent.click(screen.getByRole('button', { name: fr.stake.btnStake }));
		await waitFor(() => expect(stakeKLC).toHaveBeenCalledWith('1.5'));
	});

	it('disables Withdraw too while the pool is paused, and says so on both tabs', () => {
		paused = true;
		renderCard();
		expect(screen.getByText(en.stake.paused)).toBeTruthy();
		fireEvent.click(screen.getByRole('tab', { name: en.stake.tabWithdraw }));
		fireEvent.change(screen.getByLabelText(en.stake.amountWithdraw), { target: { value: '100' } });
		const withdraw = screen.getByRole('button', { name: en.stake.btnWithdraw }) as HTMLButtonElement;
		expect(withdraw.disabled).toBe(true);
		expect(screen.getByText(en.stake.paused)).toBeTruthy();
		fireEvent.click(withdraw);
		expect(withdrawKLC).not.toHaveBeenCalled();
	});
});
