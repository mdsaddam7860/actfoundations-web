'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getCauses } from './api';
import { currencyForCountry } from './money';
import { CURRENCIES, type CauseDTO, type CauseTierDTO, type Currency, type FundTag } from './types';

export interface CartLine {
  key: string; causeId: string; causeSlug: string; title: string; label: string; fundTag: FundTag;
  quantity: number; tierId?: string; pricesMinor?: Partial<Record<Currency, number>>;
  customUnitMinor?: number; customCurrency?: Currency;
  requiresRitualData: boolean; recurringEligible: boolean;
  duaNames: string[]; animalOrShareOption?: string; preferredIndianState?: string; specialInstructions?: string;
}

interface CartCtx {
  lines: CartLine[]; currency: Currency; setCurrency: (c: Currency) => void;
  isRecurring: boolean; setIsRecurring: (v: boolean) => void; canRecur: boolean;
  open: boolean; setOpen: (v: boolean) => void;
  fundraiserSlug: string | null; setFundraiserSlug: (s: string | null) => void;
  addLine: (l: CartLine) => void; updateLine: (key: string, patch: Partial<CartLine>) => void;
  removeLine: (key: string) => void; clear: () => void;
  unitMinor: (l: CartLine) => number | null; totalMinor: number; hasUnpriced: boolean; count: number;
  fxRates: Partial<Record<Currency, number>> | null;
  /** Set when stale lines were removed on load; show once, then dismiss. */
  notice: string | null; dismissNotice: () => void;
}

const Ctx = createContext<CartCtx | null>(null);
const STORE = 'act_cart_v1';

export function lineFromTier(cause: CauseDTO, tier: CauseTierDTO, quantity = 1): CartLine {
  return {
    key: `${cause.id}:${tier.id}`, causeId: cause.id, causeSlug: cause.slug, title: cause.title, label: tier.label,
    fundTag: cause.fundTag, quantity, tierId: tier.id, pricesMinor: tier.pricesMinor,
    requiresRitualData: cause.requiresRitualData, recurringEligible: cause.isRecurringEligible, duaNames: [],
    animalOrShareOption: tier.label,
  };
}

const isClosed = (c: CauseDTO) =>
  !!c.isCutoffPassed || (!!c.istCutoffAt && Date.now() > Date.parse(c.istCutoffAt)) ||
  c.remainingSlots === 0 || (c.maxSlotCapacity != null && c.soldSlots >= c.maxSlotCapacity);

/**
 * Reconciles saved lines with the live catalogue so stale IDs never reach checkout:
 * unpublished causes, retired tiers, closed cutoffs and sold-out slots are dropped; prices and flags are refreshed.
 */
export function reconcileLines(lines: CartLine[], causes: CauseDTO[]): { lines: CartLine[]; removed: string[]; changed: boolean } {
  const byId = new Map(causes.map((c) => [c.id, c]));
  const kept: CartLine[] = []; const removed: string[] = []; let changed = false;
  for (const l of lines) {
    const c = byId.get(l.causeId);
    if (!c || isClosed(c)) { removed.push(l.title); changed = true; continue; }
    if (l.customUnitMinor !== undefined) {
      const next = { ...l, title: c.title, requiresRitualData: c.requiresRitualData, recurringEligible: c.isRecurringEligible, fundTag: c.fundTag };
      if (JSON.stringify(next) !== JSON.stringify(l)) changed = true;
      kept.push(next); continue;
    }
    const tier = c.tiers.find((t) => t.id === l.tierId && t.isActive);
    if (!tier) { removed.push(`${l.title} (${l.label})`); changed = true; continue; }
    const next = { ...l, title: c.title, label: tier.label, pricesMinor: tier.pricesMinor, requiresRitualData: c.requiresRitualData, recurringEligible: c.isRecurringEligible, fundTag: c.fundTag };
    if (JSON.stringify(next) !== JSON.stringify(l)) changed = true;
    kept.push(next);
  }
  return { lines: kept, removed, changed };
}

export function CartProvider({ initialCurrency, children }: { initialCurrency: Currency; children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [currency, setCur] = useState<Currency>(initialCurrency);
  const [isRecurring, setRec] = useState(false);
  const [open, setOpen] = useState(false);
  const [fundraiserSlug, setFundraiserSlug] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [fxRates, setFxRates] = useState<Partial<Record<Currency, number>> | null>(null);
  const linesRef = useRef<CartLine[]>([]);
  linesRef.current = lines;

  // Pages stay statically cacheable (ISR/CDN): currency is resolved in the browser from the donor's choice, else the geo cookie.
  useEffect(() => {
    const ck = (n: string) => document.cookie.split('; ').find((c) => c.startsWith(n + '='))?.split('=')[1];
    const saved = ck('act_currency') as Currency | undefined;
    setCur(saved && CURRENCIES.includes(saved) ? saved : currencyForCountry(ck('act_geo')));
    try {
      const s = JSON.parse(localStorage.getItem(STORE) ?? 'null');
      if (Array.isArray(s?.lines)) setLines(s.lines);
      if (s?.isRecurring) setRec(true);
      if (s?.fundraiserSlug) setFundraiserSlug(s.fundraiserSlug);
    } catch { /* corrupt storage: start with an empty cart */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) try { localStorage.setItem(STORE, JSON.stringify({ lines, isRecurring, fundraiserSlug })); } catch { /* ignore */ }
  }, [lines, isRecurring, fundraiserSlug, ready]);

  // Validate the persisted cart against the live catalogue once per load. If the API is unreachable we keep the cart as is.
  useEffect(() => {
    if (!ready) return;
    let dead = false;
    getCauses({ fresh: true }).then(({ causes, fxRates: fx }) => {
      if (dead) return;
      if (fx) setFxRates(fx);
      const cur = linesRef.current;
      if (!cur.length) return;
      const r = reconcileLines(cur, causes);
      if (r.changed) setLines(r.lines);
      if (r.removed.length) setNotice(`We removed ${r.removed.length === 1 ? 'an item' : `${r.removed.length} items`} that ${r.removed.length === 1 ? 'is' : 'are'} no longer available: ${r.removed.join(', ')}.`);
    }).catch(() => { /* offline or slow API: leave the cart alone */ });
    return () => { dead = true; };
  }, [ready]);

  const setCurrency = useCallback((c: Currency) => {
    setCur(c);
    document.cookie = `act_currency=${c}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const unitMinor = useCallback((l: CartLine) => {
    if (l.customUnitMinor !== undefined) return l.customCurrency === currency ? l.customUnitMinor : null;
    return l.pricesMinor?.[currency] ?? null;
  }, [currency]);

  const value = useMemo<CartCtx>(() => {
    const canRecur = lines.length > 0 && lines.every((l) => l.recurringEligible);
    return {
      lines, currency, setCurrency, open, setOpen, fundraiserSlug, setFundraiserSlug, canRecur,
      isRecurring: isRecurring && canRecur, setIsRecurring: setRec,
      addLine: (l) => setLines((p) => {
        const hit = p.find((x) => x.key === l.key && l.customUnitMinor === undefined);
        return hit ? p.map((x) => (x === hit ? { ...x, quantity: x.quantity + l.quantity } : x)) : [...p, l];
      }),
      updateLine: (key, patch) => setLines((p) => p.map((x) => (x.key === key ? { ...x, ...patch } : x))),
      removeLine: (key) => setLines((p) => p.filter((x) => x.key !== key)),
      clear: () => { setLines([]); setFundraiserSlug(null); },
      unitMinor,
      totalMinor: lines.reduce((s, l) => s + (unitMinor(l) ?? 0) * l.quantity, 0),
      hasUnpriced: lines.some((l) => unitMinor(l) === null),
      count: lines.reduce((s, l) => s + l.quantity, 0),
      fxRates, notice, dismissNotice: () => setNotice(null),
    };
  }, [lines, currency, setCurrency, open, isRecurring, fundraiserSlug, unitMinor, fxRates, notice]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCart = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart must be used inside <CartProvider>');
  return c;
};
