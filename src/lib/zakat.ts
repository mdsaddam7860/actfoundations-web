import { toMinor } from './money';

export const ZAKAT_RATE_NUM = 25; // 2.5% = 25/1000, integer math to avoid float drift
export type NisabBasis = 'silver' | 'gold';
export type ZakatInput = Record<string, string>;

/** Nisab thresholds and the weights they correspond to, all in MINOR units of the donor's currency. */
export interface Bench { goldNisabMinor: number | null; silverNisabMinor: number | null; goldGrams: number; silverGrams: number }

// Classical weights, used only when the live Nisab endpoint is unreachable and the donor enters prices by hand.
const FALLBACK_GOLD_G = 87.48;
const FALLBACK_SILVER_G = 612.36;

/** Live config gives Nisab in MAJOR units: convert once, here, and never divide by 100 on the way in. */
export function benchFromLive(c: { goldGrams: number; silverGrams: number }, v: { goldNisabMajor: number; silverNisabMajor: number }): Bench {
  return { goldGrams: c.goldGrams, silverGrams: c.silverGrams, goldNisabMinor: Math.round(v.goldNisabMajor * 100), silverNisabMinor: Math.round(v.silverNisabMajor * 100) };
}
export function benchFromPrices(v: ZakatInput): Bench {
  const g = toMinor(v.goldPrice ?? ''); const s = toMinor(v.silverPrice ?? '');
  return { goldGrams: FALLBACK_GOLD_G, silverGrams: FALLBACK_SILVER_G, goldNisabMinor: g ? Math.round(FALLBACK_GOLD_G * g) : null, silverNisabMinor: s ? Math.round(FALLBACK_SILVER_G * s) : null };
}

const grams = (s: string) => { const n = parseFloat(s); return Number.isFinite(n) && n > 0 ? n : 0; };

export function computeZakat(v: ZakatInput, basis: NisabBasis, b: Bench) {
  // Value metals at the price implied by the Nisab itself: nisab / nisab-grams = price per gram.
  const goldValue = b.goldNisabMinor ? Math.round((grams(v.goldG ?? '') * b.goldNisabMinor) / b.goldGrams) : 0;
  const silverValue = b.silverNisabMinor ? Math.round((grams(v.silverG ?? '') * b.silverNisabMinor) / b.silverGrams) : 0;
  const assets =
    ['cash', 'bank', 'lent', 'shares', 'otherInvest', 'inventory', 'receivables'].reduce((s, k) => s + toMinor(v[k] ?? ''), 0) + goldValue + silverValue;
  const liabilities = ['debts', 'bills'].reduce((s, k) => s + toMinor(v[k] ?? ''), 0);
  const net = Math.max(0, assets - liabilities);
  const nisab = basis === 'silver' ? b.silverNisabMinor : b.goldNisabMinor;
  const due = nisab !== null && nisab > 0 && net >= nisab ? Math.round((net * ZAKAT_RATE_NUM) / 1000) : 0;
  return { assets, liabilities, net, nisab, due, goldValue, silverValue };
}
