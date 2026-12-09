import type { Currency } from './types';

/**
 * Approximate INR value of an amount, for display only ("≈ ₹X"). The payable amount is always in the donor's currency.
 * ASSUMPTION: fxRates[currency] is INR per 1 unit of that currency. If a rate looks inverted (<= 1 for a non-INR currency) we show nothing.
 */
export function inrEstimate(minor: number, currency: Currency, rates: Partial<Record<Currency, number>> | null): number | null {
  if (currency === 'INR' || !rates) return null;
  const r = rates[currency];
  return typeof r === 'number' && r > 1 ? Math.round(minor * r) : null;
}
