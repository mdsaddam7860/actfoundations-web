'use client';
import { useState } from 'react';
import { lineFromTier, useCart } from '@/lib/cart';
import { formatMinor, toMinor } from '@/lib/money';
import type { CauseDTO } from '@/lib/types';

export function TierPicker({ cause, fundraiserSlug }: { cause: CauseDTO; fundraiserSlug?: string }) {
  const { currency, addLine, setOpen, setFundraiserSlug } = useCart();
  const tiers = cause.tiers.filter((t) => t.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const [tierId, setTierId] = useState(tiers.find((t) => t.pricesMinor[currency] != null)?.id ?? tiers[0]?.id);
  const [custom, setCustom] = useState(false);
  const [qty, setQty] = useState(1);
  const [amount, setAmount] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const tier = tiers.find((t) => t.id === tierId);
  const soldOut = cause.remainingSlots === 0 || (cause.maxSlotCapacity != null && cause.soldSlots >= cause.maxSlotCapacity);
  const closed = !!cause.isCutoffPassed || soldOut;
  const maxQty = cause.remainingSlots != null && tier ? Math.max(1, Math.floor(cause.remainingSlots / Math.max(1, tier.slotsCost))) : 99;
  // Capped / ritual causes sell fixed shares only; open-amount giving is for the rest.
  const canCustom = tiers.length > 0 && !cause.requiresRitualData && cause.maxSlotCapacity == null && cause.fundTag !== 'ZAKAT';
  const openAmount = tiers.length === 0 || custom;
  const unit = tier?.pricesMinor[currency];

  function add() {
    setMsg(null);
    if (cause.istCutoffAt && Date.now() > Date.parse(cause.istCutoffAt)) return setMsg('Booking for this program has just closed.');
    if (openAmount) {
      const minor = toMinor(amount);
      if (!minor) return setMsg('Enter an amount to give.');
      addLine({ key: `${cause.id}:open:${Date.now()}`, causeId: cause.id, causeSlug: cause.slug, title: cause.title, label: 'Your gift', fundTag: cause.fundTag,
        quantity: 1, customUnitMinor: minor, customCurrency: currency, requiresRitualData: cause.requiresRitualData, recurringEligible: cause.isRecurringEligible, duaNames: [] });
    } else {
      if (!tier || unit == null) return setMsg(`This option is not available in ${currency}.`);
      addLine({ ...lineFromTier(cause, tier, qty), preferredIndianState: cause.targetIndianState });
    }
    setFundraiserSlug(fundraiserSlug ?? null);
    setOpen(true);
  }

  const row = (active: boolean, disabled: boolean) => `flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4 ${active ? 'border-forest bg-sand-2' : 'border-forest/20'} ${disabled ? 'opacity-50' : ''}`;
  return (
    <div className="card p-6">
      <h2 className="text-2xl font-semibold">{tiers.length === 0 ? 'Choose your gift' : 'Choose an option'}</h2>
      {closed ? <p className="mt-4 font-medium text-red-800">{soldOut ? 'All slots are booked.' : 'Booking has closed.'}</p> : (
        <>
          {tiers.length > 0 && (
            <fieldset className="mt-4 space-y-3">
              <legend className="sr-only">Options</legend>
              {tiers.map((t) => {
                const p = t.pricesMinor[currency];
                return (
                  <label key={t.id} className={row(!custom && tierId === t.id, p == null)}>
                    <span className="flex items-start gap-3">
                      <input type="radio" name="tier" className="mt-1 accent-forest" disabled={p == null} checked={!custom && tierId === t.id} onChange={() => { setTierId(t.id); setCustom(false); }} />
                      <span><span className="font-semibold">{t.label}</span>{t.description && <span className="block text-sm text-slate-warm">{t.description}</span>}</span>
                    </span>
                    <span className="price font-semibold text-forest">{p == null ? `Not in ${currency}` : formatMinor(p, currency)}</span>
                  </label>
                );
              })}
              {canCustom && (
                <label className={row(custom, false)}>
                  <span className="flex items-start gap-3"><input type="radio" name="tier" className="mt-1 accent-forest" checked={custom} onChange={() => setCustom(true)} /><span className="font-semibold">Other amount</span></span>
                </label>
              )}
            </fieldset>
          )}
          {openAmount && (
            <div className="mt-4">
              <label className="label" htmlFor="amt">Amount in {currency}</label>
              <input id="amt" inputMode="decimal" className="field num" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))} />
            </div>
          )}
          {!openAmount && (
            <div className="num mt-5 flex items-center gap-4">
              <span className="label !mb-0">Quantity</span>
              <button aria-label="Decrease" className="h-10 w-10 rounded-full border border-forest/25" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
              <span className="w-6 text-center">{qty}</span>
              <button aria-label="Increase" className="h-10 w-10 rounded-full border border-forest/25" onClick={() => setQty(Math.min(maxQty, qty + 1))}>+</button>
            </div>
          )}
          {msg && <p role="alert" className="err">{msg}</p>}
          <button className="btn-donate mt-6 w-full" onClick={add}>
            {!openAmount && unit != null ? `Add to donation · ${formatMinor(unit * qty, currency)}` : 'Add to donation'}
          </button>
          {cause.isRecurringEligible && <p className="hint">You can make this a monthly gift at checkout.</p>}
        </>
      )}
    </div>
  );
}
