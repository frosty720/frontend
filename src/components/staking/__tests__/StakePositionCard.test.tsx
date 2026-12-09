/**
 * @vitest-environment jsdom
 *
 * KalyStaking marks claimReward, withdraw and exit whenNotPaused, so while the pool is paused Claim and Exit
 * must be disabled (a click would broadcast a reverting transaction and burn gas). Exit hands the hook the
 * whole staked balance, which it withdraws before claiming.
 */
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import React from 'react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { DictionaryProvider } from '@/i18n/DictionaryProvider';
import en from '@/i18n/dictionaries/en';

const STAKED = 5150n * 10n ** 18n;
const claimRewards = vi.fn(async () => '0xclaim');
const exitStaking = vi.fn(async () => ['0xw', '0xc'] as const);
const toast = { success: vi.fn(), error: vi.fn() };
let paused = false;

vi.mock('@/hooks/useWallet', () => ({ useWallet: () => ({ address: '0xabc', isConnected: true }) }));
vi.mock('@/components/ui/toast', () => ({ useToast: () => toast }));
vi.mock('@/hooks/staking', () => ({
	useStakingBalances: () => ({
		stakedBalance: STAKED,
		earnedRewards: 260n * 10n ** 18n,
		apr: 17.82,
		poolSharePercentage: 44.76,
		hasStakedBalance: true,
		hasEarnedRewards: true,
		isPaused: paused,
		isLoading: false,
	}),
	useStakingActions: () => ({ claimRewards, exitStaking }),
}));

import StakePositionCard from '../StakePositionCard';

function renderCard() {
	render(
		<DictionaryProvider dict={en} locale="en">
			<StakePositionCard />
		</DictionaryProvider>,
	);
}

const claimButton = () => screen.getByRole('button', { name: /^Claim/ }) as HTMLButtonElement;
const exitButton = () => screen.getByRole('button', { name: en.stake.exit }) as HTMLButtonElement;

describe('StakePositionCard', () => {
	beforeEach(() => {
		paused = false;
		claimRewards.mockClear();
		exitStaking.mockClear();
		vi.spyOn(window, 'confirm').mockReturnValue(true);
	});
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	it('exits with the whole staked balance', async () => {
		renderCard();
		fireEvent.click(exitButton());
		await waitFor(() => expect(exitStaking).toHaveBeenCalledWith(STAKED));
	});

	it('disables Claim and Exit and says so while the pool is paused', () => {
		paused = true;
		renderCard();
		expect(claimButton().disabled).toBe(true);
		expect(exitButton().disabled).toBe(true);
		expect(screen.getByText(en.stake.paused)).toBeTruthy();
		fireEvent.click(claimButton());
		fireEvent.click(exitButton());
		expect(claimRewards).not.toHaveBeenCalled();
		expect(exitStaking).not.toHaveBeenCalled();
	});

	it('leaves Claim and Exit enabled when the pool is running', () => {
		renderCard();
		expect(claimButton().disabled).toBe(false);
		expect(exitButton().disabled).toBe(false);
		expect(screen.queryByText(en.stake.paused)).toBeNull();
	});
});
