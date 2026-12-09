'use client';
import { useCart } from '@/lib/cart';
import { formatMinor } from '@/lib/money';
import type { CauseTierDTO } from '@/lib/types';

export function PriceFrom({ tiers }: { tiers: CauseTierDTO[] }) {
  const { currency } = useCart();
  const prices = tiers.filter((t) => t.isActive).map((t) => t.pricesMinor[currency]).filter((p): p is number => typeof p === 'number');
  if (!prices.length) return <span className="text-sm text-slate-warm">Choose your amount</span>;
  return <span className="price text-sm text-slate-warm">From <strong className="text-base text-forest">{formatMinor(Math.min(...prices), currency)}</strong></span>;
}
