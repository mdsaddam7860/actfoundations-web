'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { useCart } from '@/lib/cart';
import { formatMinor } from '@/lib/money';
import { inrEstimate } from '@/lib/fx';

export function CartDrawer() {
  const { open, setOpen, lines, currency, unitMinor, totalMinor, hasUnpriced, removeLine, updateLine, notice, dismissNotice, fxRates } = useCart();
  const inr = inrEstimate(totalMinor, currency, fxRates);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
      <aside role="dialog" aria-modal="true" aria-label="Your donation" className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-sand shadow-2xl">
        <div className="flex items-center justify-between border-b border-line p-5">
          <h2 className="text-2xl font-semibold">Your donation</h2>
          <button className="btn-quiet !px-4" onClick={() => setOpen(false)}>Close</button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {notice && <p role="status" className="rounded-xl border border-gold/50 bg-gold/10 p-4 text-sm text-ink-2">{notice} <button className="font-semibold underline" onClick={dismissNotice}>Dismiss</button></p>}
          {lines.length === 0 && <p className="text-slate-warm">Your donation is empty. Add a Qurbani share, Zakat or a ration kit to begin.</p>}
          {lines.map((l) => {
            const unit = unitMinor(l);
            return (
              <div key={l.key} className="card p-4">
                <div className="flex justify-between gap-3">
                  <div><p className="font-semibold">{l.title}</p><p className="text-sm text-slate-warm">{l.label}</p></div>
                  <p className="price font-semibold">{unit === null ? '—' : formatMinor(unit * l.quantity, currency)}</p>
                </div>
                {unit === null && <p className="err">Not priced in {currency}. Remove it and add it again, or switch currency.</p>}
                <div className="mt-3 flex items-center justify-between">
                  {l.customUnitMinor === undefined ? (
                    <div className="num flex items-center gap-3">
                      <button aria-label="Decrease quantity" className="h-9 w-9 rounded-full border border-forest/25" onClick={() => updateLine(l.key, { quantity: Math.max(1, l.quantity - 1) })}>−</button>
                      <span>{l.quantity}</span>
                      <button aria-label="Increase quantity" className="h-9 w-9 rounded-full border border-forest/25" onClick={() => updateLine(l.key, { quantity: l.quantity + 1 })}>+</button>
                    </div>
                  ) : <span className="rounded-full bg-sand-2 px-3 py-1 text-xs font-medium text-forest">Tagged {l.fundTag}</span>}
                  <button className="text-sm text-slate-warm underline" onClick={() => removeLine(l.key)}>Remove</button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="border-t border-line p-5">
          <div className="mb-4 flex justify-between text-lg"><span>Total</span><span className="price font-semibold">{formatMinor(totalMinor, currency)}</span></div>
          {inr && <p className="price -mt-3 mb-4 text-right text-sm text-slate-warm">≈ {formatMinor(inr, 'INR')}</p>}
          <Link href="/checkout" onClick={() => setOpen(false)} aria-disabled={!lines.length || hasUnpriced}
            className={`btn-donate w-full ${!lines.length || hasUnpriced ? 'pointer-events-none opacity-50' : ''}`}>Continue to details</Link>
        </div>
      </aside>
    </div>
  );
}
