'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useCart } from '@/lib/cart';
import { ApiError, createIntent } from '@/lib/api';
import { formatMinor } from '@/lib/money';
import { inrEstimate } from '@/lib/fx';
import { COUNTRIES, buildIntent, countryName, emptyDonor, idempotencyKeyFor, validate, type DonorForm, type Errors } from '@/lib/checkout';
import { buildAttribution, generateMetaEventId, track } from '@/lib/tracking';
import { useConsent } from '@/lib/consent';
import type { IntentResponse } from '@/lib/types';
import { PaymentPanel } from './PaymentPanel';

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <p className="hint" id={`${id}-h`}>{hint}</p>}
      {error && <p className="err" id={`${id}-e`} role="alert">{error}</p>}
    </div>
  );
}

export function CheckoutClient() {
  const cart = useCart();
  const consent = useConsent();
  const [d, setD] = useState<DonorForm>(emptyDonor);
  const [errors, setErrors] = useState<Errors>({});
  const [serverErr, setServerErr] = useState<string | null>(null);
  const [intent, setIntent] = useState<IntentResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const eventId = useRef<string>('');
  const fired = useRef(false);

  // One Meta event_id per checkout session; reused for InitiateCheckout (browser) and the order (server Donate dedupe).
  useEffect(() => {
    try {
      eventId.current = sessionStorage.getItem('act_checkout_event') ?? generateMetaEventId('act');
      sessionStorage.setItem('act_checkout_event', eventId.current);
    } catch { eventId.current = generateMetaEventId('act'); }
  }, []);
  useEffect(() => {
    if (consent !== 'granted' || fired.current || !cart.lines.length || !eventId.current) return;
    fired.current = true;
    const t = setTimeout(() => track('InitiateCheckout', { currency: cart.currency, value: cart.totalMinor / 100, num_items: cart.count }, eventId.current), 600);
    return () => clearTimeout(t);
  }, [consent, cart.lines.length, cart.currency, cart.totalMinor, cart.count]);

  const set = <K extends keyof DonorForm>(k: K, v: DonorForm[K]) => setD((p) => ({ ...p, [k]: v }));
  const err = (k: string) => errors[k];
  const aria = (k: string) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `${k}-e` : undefined });
  const ritualLines = useMemo(() => cart.lines.filter((l) => l.requiresRitualData), [cart.lines]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setServerErr(null);
    const v = validate(d, cart.lines);
    if (cart.hasUnpriced) v.cart = 'Some items are not priced in this currency. Remove them or switch currency.';
    setErrors(v);
    if (Object.keys(v).length) { document.getElementById(Object.keys(v)[0])?.focus(); return; }
    setBusy(true);
    try {
      const payload = buildIntent(d, cart.lines, cart.currency, cart.isRecurring, buildAttribution(eventId.current), cart.fundraiserSlug);
      const res = await createIntent(payload, idempotencyKeyFor(payload));
      sessionStorage.setItem('act_pending', JSON.stringify({ publicRef: res.publicRef, currency: res.currency, totalMinor: res.totalMinor, metaEventId: res.metaEventId }));
      setIntent(res);
    } catch (x) {
      if (x instanceof ApiError) {
        const fe: Errors = {};
        Object.entries(x.fieldErrors).forEach(([k, m]) => { fe[k] = m[0]; });
        setErrors(fe);
        setServerErr(x.status === 409 ? 'Some slots sold out while you were checking out. Please review your items.'
          : x.status === 422 ? `${x.message} Please review your items or switch currency, then try again.` : x.message);
      } else setServerErr('We could not reach the server. Please check your connection and try again.');
    } finally { setBusy(false); }
  }

  if (!cart.lines.length && !intent) {
    return <div className="card p-8"><p className="text-lg">Your donation is empty.</p><Link href="/#give" className="btn-primary mt-4">Choose where to give</Link></div>;
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="space-y-8">
        {intent ? (
          <PaymentPanel intent={intent} onEdit={() => setIntent(null)}
            prefill={{ name: `${d.firstName} ${d.lastName}`.trim(), email: d.email, contact: d.wantsWhatsApp ? d.phone : undefined }} />
        ) : (
          <form onSubmit={submit} noValidate className="space-y-8">
            {cart.notice && <p role="status" className="rounded-xl border border-gold/50 bg-gold/10 p-4 text-sm text-ink-2">{cart.notice} <button type="button" className="font-semibold underline" onClick={cart.dismissNotice}>Dismiss</button></p>}
            {serverErr && <p role="alert" className="rounded-xl border border-red-800/30 bg-red-50 p-4 text-sm font-medium text-red-900">{serverErr}</p>}
            {err('cart') && <p className="err" id="cart">{err('cart')}</p>}

            {ritualLines.length > 0 && (
              <section className="card p-6" aria-labelledby="dua-h">
                <h2 id="dua-h" className="text-2xl font-semibold">Names for Dua</h2>
                <p className="mt-2 text-slate-warm">
                  Write the names you want remembered, one per line. They are passed to our coordinator in India and recited at the time of the sacrifice, or noted in the distribution log for that item. For Qurbani, one name per share is usual.
                </p>
                <div className="mt-5 space-y-5">
                  {ritualLines.map((l) => (
                    <div key={l.key} className="space-y-4 rounded-xl bg-sand-2/60 p-4">
                      <Field id={`dua.${l.key}`} label={`${l.title}: ${l.label}${l.quantity > 1 ? ` × ${l.quantity}` : ''}`} error={err(`dua.${l.key}`)}>
                        <textarea id={`dua.${l.key}`} rows={3} className="field" placeholder={'Amina Rahman\nYusuf Rahman'}
                          value={l.duaNames.join('\n')} onChange={(e) => cart.updateLine(l.key, { duaNames: e.target.value.split('\n') })} {...aria(`dua.${l.key}`)} />
                      </Field>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field id={`state.${l.key}`} label="Preferred state in India (optional)">
                          <input id={`state.${l.key}`} className="field" value={l.preferredIndianState ?? ''} onChange={(e) => cart.updateLine(l.key, { preferredIndianState: e.target.value })} />
                        </Field>
                        <Field id={`note.${l.key}`} label="Special instructions (optional)">
                          <input id={`note.${l.key}`} className="field" maxLength={300} value={l.specialInstructions ?? ''} onChange={(e) => cart.updateLine(l.key, { specialInstructions: e.target.value })} />
                        </Field>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="card p-6" aria-labelledby="you-h">
              <h2 id="you-h" className="text-2xl font-semibold">Your details</h2>
              <p className="mt-2 text-slate-warm">We need these to issue your receipt and to meet Indian reporting rules for foreign contributions.</p>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field id="donor.firstName" label="First name" error={err('donor.firstName')}><input id="donor.firstName" autoComplete="given-name" className="field" value={d.firstName} onChange={(e) => set('firstName', e.target.value)} {...aria('donor.firstName')} /></Field>
                <Field id="donor.lastName" label="Last name" error={err('donor.lastName')}><input id="donor.lastName" autoComplete="family-name" className="field" value={d.lastName} onChange={(e) => set('lastName', e.target.value)} {...aria('donor.lastName')} /></Field>
                <div className="sm:col-span-2"><Field id="donor.email" label="Email for your receipt" error={err('donor.email')}><input id="donor.email" type="email" autoComplete="email" className="field" value={d.email} onChange={(e) => set('email', e.target.value)} {...aria('donor.email')} /></Field></div>
                <Field id="donor.country" label="Country of residence" error={err('donor.country')}>
                  <select id="donor.country" autoComplete="country" className="field" value={d.country} onChange={(e) => set('country', e.target.value)} {...aria('donor.country')}>
                    <option value="">Select…</option>{COUNTRIES.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}
                  </select>
                </Field>
                <Field id="donor.nationality" label="Nationality" error={err('donor.nationality')}>
                  <select id="donor.nationality" className="field" value={d.nationality} onChange={(e) => set('nationality', e.target.value)} {...aria('donor.nationality')}>
                    <option value="">Select…</option>{COUNTRIES.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}
                  </select>
                </Field>
                <div className="sm:col-span-2"><Field id="donor.address" label="Postal address" error={err('donor.address')}><textarea id="donor.address" rows={2} autoComplete="street-address" className="field" value={d.address} onChange={(e) => set('address', e.target.value)} {...aria('donor.address')} /></Field></div>
                {d.country === 'IN' && (
                  <div className="sm:col-span-2"><Field id="donor.pan" label="PAN (optional, for 80G receipts)"><input id="donor.pan" className="field uppercase" maxLength={10} value={d.pan} onChange={(e) => set('pan', e.target.value)} /></Field></div>
                )}
              </div>
              <label className="mt-5 flex cursor-pointer items-start gap-3 text-[15px]">
                <input type="checkbox" className="mt-1 h-5 w-5 accent-forest" checked={d.isAnonymous} onChange={(e) => set('isAnonymous', e.target.checked)} />
                <span>Keep my name off public pages. <span className="text-slate-warm">We still need your details for the receipt.</span></span>
              </label>
            </section>

            <section className="card p-6" aria-labelledby="proof-h">
              <h2 id="proof-h" className="text-2xl font-semibold">How you receive proof</h2>
              <p className="mt-2 text-slate-warm">Your receipt always comes by email. Photos and videos of your distribution can also come to your phone.</p>
              <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl bg-sand-2 p-4">
                <input type="checkbox" className="mt-1 h-5 w-5 accent-forest" checked={d.wantsWhatsApp} onChange={(e) => set('wantsWhatsApp', e.target.checked)} />
                <span className="font-medium">Send me video/photo confirmation via WhatsApp</span>
              </label>
              {d.wantsWhatsApp && (
                <div className="mt-4">
                  <Field id="donor.phone" label="WhatsApp number with country code" error={err('donor.phone')} hint="We only use this for your proof and order updates.">
                    <input id="donor.phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+44 7700 900123" className="field num" value={d.phone} onChange={(e) => set('phone', e.target.value)} {...aria('donor.phone')} />
                  </Field>
                </div>
              )}
            </section>

            {cart.canRecur && (
              <label className="card flex cursor-pointer items-start gap-3 p-6">
                <input type="checkbox" className="mt-1 h-5 w-5 accent-forest" checked={cart.isRecurring} onChange={(e) => cart.setIsRecurring(e.target.checked)} />
                <span><span className="font-semibold">Repeat this every month.</span> <span className="text-slate-warm">Cancel any time from your donor portal.</span></span>
              </label>
            )}

            <button className="btn-donate w-full text-base" disabled={busy}>{busy ? 'Preparing payment…' : 'Continue to payment'}</button>
          </form>
        )}
      </div>

      <aside className="h-fit lg:sticky lg:top-24">
        <div className="card p-6">
          <h2 className="text-2xl font-semibold">Summary</h2>
          <ul className="mt-4 divide-y divide-line">
            {cart.lines.map((l) => {
              const u = cart.unitMinor(l);
              return (
                <li key={l.key} className="flex justify-between gap-4 py-3 text-[15px]">
                  <span>{l.title}<span className="block text-sm text-slate-warm">{l.label}{l.customUnitMinor === undefined && ` × ${l.quantity}`}</span></span>
                  <span className="price font-medium">{u === null ? '—' : formatMinor(u * l.quantity, cart.currency)}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex justify-between border-t border-line pt-4 text-lg font-semibold">
            <span>{cart.isRecurring ? 'Monthly total' : 'Total'}</span><span className="price text-forest">{formatMinor(cart.totalMinor, cart.currency)}</span>
          </div>
          {(() => { const e = inrEstimate(cart.totalMinor, cart.currency, cart.fxRates); return e ? <p className="price mt-1 text-right text-sm text-slate-warm">≈ {formatMinor(e, 'INR')}</p> : null; })()}
          <p className="hint">Prices shown in {cart.currency}. Change currency from the header before you pay.</p>
        </div>
      </aside>
    </div>
  );
}
