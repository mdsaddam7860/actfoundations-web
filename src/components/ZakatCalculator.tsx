'use client';
import { useMemo, useState } from 'react';
import { useCart } from '@/lib/cart';
import { formatMinor } from '@/lib/money';
import { benchFromLive, benchFromPrices, computeZakat, type NisabBasis, type ZakatInput } from '@/lib/zakat';
import type { CauseDTO, NisabConfig } from '@/lib/types';

type Field = { id: string; label: string; hint?: string; unit?: 'money' | 'grams' | 'price'; manualOnly?: boolean };
const STEPS: { title: string; intro: string; fields: Field[] }[] = [
  { title: 'Cash and bank balances', intro: 'Include what you hold today, in any account.', fields: [
    { id: 'cash', label: 'Cash in hand' }, { id: 'bank', label: 'Savings and current accounts' },
    { id: 'lent', label: 'Money owed to you', hint: 'Only loans you expect to be repaid.' } ] },
  { title: 'Gold and silver', intro: 'Enter the weight you own. We value it at today’s market price.', fields: [
    { id: 'goldG', label: 'Gold you own', unit: 'grams' }, { id: 'silverG', label: 'Silver you own', unit: 'grams' },
    { id: 'goldPrice', label: 'Gold price per gram', unit: 'price', manualOnly: true }, { id: 'silverPrice', label: 'Silver price per gram', unit: 'price', manualOnly: true } ] },
  { title: 'Investments and shares', intro: 'Use today’s market value.', fields: [
    { id: 'shares', label: 'Shares and funds held for investment' }, { id: 'otherInvest', label: 'Other investments' } ] },
  { title: 'Business assets', intro: 'Skip this step if you have no business.', fields: [
    { id: 'inventory', label: 'Stock for sale (at cost or market value)' }, { id: 'receivables', label: 'Trade receivables due to you' } ] },
  { title: 'Short-term liabilities', intro: 'Deduct only what is due within the next 12 months.', fields: [
    { id: 'debts', label: 'Loan and credit card payments due' }, { id: 'bills', label: 'Bills and rent due' } ] },
];

export function ZakatCalculator({ cause, nisab }: { cause: CauseDTO | null; nisab: NisabConfig | null }) {
  const { currency, addLine, setOpen } = useCart();
  const [step, setStep] = useState(0);
  const [vals, setVals] = useState<ZakatInput>({});
  const [basis, setBasis] = useState<NisabBasis>(nisab?.recommendedDefault ?? 'silver');

  const live = nisab?.byCurrency?.[currency];
  const bench = useMemo(() => (live && nisab ? benchFromLive(nisab, live) : benchFromPrices(vals)), [live, nisab, vals]);
  const r = useMemo(() => computeZakat(vals, basis, bench), [vals, basis, bench]);
  const last = step === STEPS.length;
  const fieldsFor = (i: number) => STEPS[i].fields.filter((f) => !f.manualOnly || !live);

  const add = () => {
    if (!cause || r.due <= 0) return;
    addLine({
      key: `zakat-${Date.now()}`, causeId: cause.id, causeSlug: cause.slug, title: 'Zakat al-Mal', label: 'Calculated Zakat',
      fundTag: 'ZAKAT', quantity: 1, customUnitMinor: r.due, customCurrency: currency, // integer minor units
      requiresRitualData: false, recurringEligible: false, duaNames: [],
    });
    setOpen(true);
  };

  return (
    <div className="card p-6 md:p-8">
      <ol className="mb-8 flex gap-2" aria-label="Progress">
        {[...STEPS, { title: 'Result' }].map((s, i) => (
          <li key={s.title} className="flex-1"><div className={`h-1.5 rounded-full ${i <= step ? 'bg-forest' : 'bg-forest/15'}`} /><span className="sr-only">{s.title}</span></li>
        ))}
      </ol>

      {!last ? (
        <form onSubmit={(e) => { e.preventDefault(); setStep(step + 1); }}>
          <h2 className="text-3xl font-semibold">{STEPS[step].title}</h2>
          <p className="mt-2 text-slate-warm">{STEPS[step].intro} <span className="num">All amounts in {currency}.</span></p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {fieldsFor(step).map((f) => (
              <div key={f.id}>
                <label className="label" htmlFor={f.id}>{f.label}{f.unit === 'grams' && ' (grams)'}</label>
                <div className="relative">
                  <input id={f.id} inputMode="decimal" autoComplete="off" className="field num pr-16" placeholder="0"
                    value={vals[f.id] ?? ''} onChange={(e) => setVals({ ...vals, [f.id]: e.target.value.replace(/[^\d.,]/g, '') })} />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-warm">{f.unit === 'grams' ? 'g' : currency}</span>
                </div>
                {f.hint && <p className="hint">{f.hint}</p>}
              </div>
            ))}
          </div>
          {step === 1 && !live && <p className="hint mt-4">Live gold and silver prices are unavailable for {currency} right now, so please enter today’s price per gram.</p>}
          <div className="mt-8 flex justify-between">
            <button type="button" className="btn-quiet" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
            <button className="btn-primary">{step === STEPS.length - 1 ? 'See my Zakat' : 'Continue'}</button>
          </div>
        </form>
      ) : (
        <div>
          <h2 className="text-3xl font-semibold">Your Zakat</h2>
          <fieldset className="mt-4">
            <legend className="label">Nisab based on</legend>
            <div className="flex flex-wrap gap-3 text-sm">
              {(['silver', 'gold'] as const).map((b) => (
                <label key={b} className={`cursor-pointer rounded-full border px-4 py-2 ${basis === b ? 'border-forest bg-forest text-sand' : 'border-forest/25'}`}>
                  <input type="radio" name="basis" className="sr-only" checked={basis === b} onChange={() => setBasis(b)} />
                  {b === 'silver' ? 'Silver' : 'Gold'}{nisab && ` (${b === 'silver' ? nisab.silverGrams : nisab.goldGrams} g)`}{nisab?.recommendedDefault === b && ' · recommended'}
                </label>
              ))}
            </div>
          </fieldset>
          <dl className="num mt-6 divide-y divide-line rounded-xl border border-line text-[15px]">
            {([['Total zakatable assets', r.assets], ['Short-term liabilities', -r.liabilities], ['Net wealth', r.net]] as const).map(([k, v]) => (
              <div key={k} className="flex justify-between p-4"><dt>{k}</dt><dd>{formatMinor(v, currency)}</dd></div>
            ))}
            <div className="flex justify-between p-4"><dt>Nisab</dt><dd>{r.nisab == null ? `Add a ${basis} price in step 2` : formatMinor(r.nisab, currency)}</dd></div>
            <div className="flex justify-between bg-sand-2 p-4 text-lg font-semibold"><dt>Zakat due (2.5%)</dt><dd className="text-forest">{formatMinor(r.due, currency)}</dd></div>
          </dl>
          {live && nisab && <p className="hint mt-3">Nisab updated {new Date(nisab.updatedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}.</p>}
          {r.nisab != null && r.due === 0 && <p className="mt-4 text-slate-warm">Your net wealth is below the Nisab, so Zakat is not due on it. You can still give Sadaqah at any time.</p>}
          {!cause && <p className="err">Zakat giving is temporarily unavailable. Please try again shortly.</p>}
          <div className="mt-8 flex flex-wrap justify-between gap-3">
            <button className="btn-quiet" onClick={() => setStep(STEPS.length - 1)}>Edit answers</button>
            <button className="btn-donate" disabled={!cause || r.due <= 0} onClick={add}>Add Zakat to Donation</button>
          </div>
          <p className="hint mt-4">This calculator is a guide. If your situation is complex, consult a qualified scholar.</p>
        </div>
      )}
    </div>
  );
}
