import type { Currency } from './types';

// All seven supported currencies use 2 minor-unit digits (contract §1.5).
export const formatMinor = (minor: number, currency: Currency) =>
  new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: minor % 100 === 0 ? 0 : 2 }).format(minor / 100);

/** "1,250.50" -> 125050. Returns 0 for blanks/invalid input. Never returns a float. */
export function toMinor(input: string): number {
  const n = parseFloat(input.replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}

const EUR = ['DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'AT', 'IE', 'PT', 'FI', 'GR', 'LU'];
const MAP: Record<string, Currency> = { US: 'USD', GB: 'GBP', AE: 'AED', SA: 'SAR', MY: 'MYR', IN: 'INR' };
export const currencyForCountry = (cc?: string | null): Currency =>
  !cc ? 'USD' : EUR.includes(cc.toUpperCase()) ? 'EUR' : MAP[cc.toUpperCase()] ?? 'USD';
