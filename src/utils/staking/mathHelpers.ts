/**
 * Mathematical Helper Functions for Staking
 * Copied from production KalyCoinStaking implementation
 * These functions handle APR calculations, time formatting, and number formatting
 */

import type { ErrorCode } from '@/lib/userError'

const oneDay = 86400;

/**
 * Convert Wei to Ether (divide by 10^18)
 * @param numb - Number in Wei
 * @returns Number in Ether
 */
export const fromWei = (numb: number): number => {
  return numb / 10 ** 18;
};

/**
 * Calculate APR percentage from rewards and total staked amount
 * @param numberOfRewards - Total rewards for the period (in Wei)
 * @param totalAmount - Total staked amount (in Wei)
 * @returns APR percentage as a number
 */
export const calcPercent = (
  numberOfRewards: bigint,
  totalAmount: bigint
): number => {
  if (totalAmount === BigInt(0)) return 0;
  return Math.round((Number(numberOfRewards) * 100) / Number(totalAmount));
};

/**
 * Calculate days remaining until timestamp
 * @param timeStamp - End timestamp (in seconds)
 * @returns Number of days remaining (0 if already passed)
 */
export const calcEndingTime = (timeStamp: bigint): number => {
  const currentStamp = Date.now() / 1000; // Calculate current time dynamically
  const days = Math.round((Number(timeStamp) - currentStamp) / oneDay);
  if (days > 0) {
    return days;
  } else return 0;
};

/**
 * Format number to appropriate decimal places (max 6 decimals)
 * @param value - Number to format
 * @returns Formatted string with appropriate decimals (max 6)
 */
export const toFixedDigits = (value: number): string => {
  if (value >= 10) {
    return value.toFixed(6);
  } else if (value < 10 && value >= 1) {
    return value.toFixed(6);
  } else return value.toFixed(6);
};

/**
 * Format address for display (truncate middle)
 * @param address - Full address string
 * @returns Truncated address string
 */
export const formatAddress = (address: string): string => {
  if (!address) return '';
  return address.slice(0, 6) + '...' + address.slice(-4);
};

/**
 * Calculate APR from reward rate and total supply
 * @param rewardRate - Reward rate per second
 * @param totalSupply - Total staked amount
 * @returns APR percentage
 */
export const calculateAPR = (rewardRate: bigint, totalSupply: bigint): number => {
  if (totalSupply === BigInt(0) || rewardRate === BigInt(0)) return 0;
  
  // Calculate annual rewards (rewardRate * seconds in year)
  const secondsInYear = BigInt(365 * 24 * 60 * 60);
  const annualRewards = rewardRate * secondsInYear;
  
  // Calculate APR percentage
  return Number((annualRewards * BigInt(100)) / totalSupply);
};

/**
 * Format KMT amount for display
 * @param amount - Amount in Wei (bigint)
 * @returns Formatted string with KMT suffix
 */
export const formatKLCAmount = (amount: bigint): string => {
  const ethAmount = Number(amount) / 10 ** 18;
  return `${toFixedDigits(ethAmount)} KMT`;
};

/**
 * Parse KMT amount from string to Wei
 * @param amount - Amount string (e.g., "1.5")
 * @returns Amount in Wei (bigint)
 */
export const parseKLCAmount = (amount: string): bigint => {
  try {
    const ethAmount = parseFloat(amount);
    if (isNaN(ethAmount)) return BigInt(0);

    // Avoid scientific notation by using string manipulation for large numbers
    const [integerPart, decimalPart = ''] = amount.split('.');
    const paddedDecimal = decimalPart.padEnd(18, '0').slice(0, 18);
    const weiString = integerPart + paddedDecimal;

    return BigInt(weiString);
  } catch {
    return BigInt(0);
  }
};

/** The decimal separator of a number locale: ',' for fr-FR, '.' for en-US. */
const decimalSeparator = (numberLocale: string): string =>
  new Intl.NumberFormat(numberLocale).formatToParts(1.5).find((part) => part.type === 'decimal')?.value ?? '.';

/**
 * A typed amount as a decimal string. Where the page's language writes decimals with a comma (French), a comma is
 * the decimal point, so "1,5" is 1.5 and not 15. Elsewhere (English) a comma is kept, so validateStakeAmount
 * rejects "1,000" instead of guessing whether it means 1000 or 1. Anything else but digits and '.' is dropped.
 */
export const normalizeAmountInput = (raw: string, numberLocale: string): string => {
  const decimalComma = decimalSeparator(numberLocale) === ',';
  return (decimalComma ? raw.replace(/,/g, '.') : raw).replace(/[^0-9.,]/g, '');
};

/**
 * Check if amount is valid for staking
 * @param amount - Amount string
 * @param balance - Available balance in Wei
 * @returns Validation result
 */
export const validateStakeAmount = (amount: string, balance: bigint): {
  isValid: boolean;
  error?: string;
  /** Dictionary key (`errors.*`) for showing `error` in the reader's language. */
  errorCode?: Extract<ErrorCode, 'amountRequired' | 'invalidAmount' | 'insufficientBalance'>;
} => {
  if (!amount || amount === '0') {
    return { isValid: false, error: 'Amount is required', errorCode: 'amountRequired' };
  }

  // Only a plain decimal is an amount: parseKLCAmount would read "1.5.5" as 1.5 and "1,000" as nothing.
  const amountWei = /^\d*\.?\d*$/.test(amount) ? parseKLCAmount(amount) : BigInt(0);
  if (amountWei === BigInt(0)) {
    return { isValid: false, error: 'Invalid amount', errorCode: 'invalidAmount' };
  }

  if (amountWei > balance) {
    return { isValid: false, error: 'Insufficient balance', errorCode: 'insufficientBalance' };
  }
  
  return { isValid: true };
};
