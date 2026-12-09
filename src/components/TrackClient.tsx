'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ApiError, trackOrder } from '@/lib/api';
import { useCart } from '@/lib/cart';
import { useConsent } from '@/lib/consent';
import { track } from '@/lib/tracking';
import type { TrackResult } from '@/lib/types';
import { ProofMedia } from './ProofMedia';

const STAGES = ['QUEUED', 'SCHEDULED', 'EXECUTED', 'PROOF_SENT'] as const;
const LABEL: Record<string, string> = { QUEUED: 'Received', SCHEDULED: 'Scheduled', EXECUTED: 'Completed', PROOF_SENT: 'Proof sent' };
const fmt = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString('en-GB', { dateStyle: 'medium' }) : null);
const POLL_MS = 2000; const POLL_MAX = 10; // ~20s

export function TrackClient() {
  const qs = useSearchParams();
  const urlRef = qs.get('ref') ?? '';
  const returned = qs.get('redirect_status'); // set by Stripe, and by our Razorpay handler
  const { clear } = useCart();
  const consent = useConsent();
  const [ref, setRef] = useState(urlRef);
  const [res, setRes] = useState<TrackResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const lookup = useCallback(async (r: string) => {
    setBusy(true); setErr(null); setRes(null); setGaveUp(false); setConfirming(false);
    try {
      let data = await trackOrder(r.trim());
      if (alive.current) setRes(data);
      // The webhook is what marks PAID, so wait for it instead of trusting the client-side success.
      for (let i = 0; i < POLL_MAX && data.paymentStatus === 'PENDING' && alive.current; i++) {
        setConfirming(true);
        await new Promise((ok) => setTimeout(ok, POLL_MS));
        if (!alive.current) return;
        data = await trackOrder(r.trim());
        setRes(data);
      }
      if (alive.current) { setConfirming(false); setGaveUp(data.paymentStatus === 'PENDING'); }
    } catch (e) {
      if (alive.current) setErr(e instanceof ApiError && e.status === 404 ? 'We could not find that reference. Check it matches your receipt, e.g. ACT-2026-8F92A1.' : 'Something went wrong. Please try again.');
    } finally { if (alive.current) setBusy(false); }
  }, []);

  useEffect(() => { if (urlRef) lookup(urlRef); }, [urlRef, lookup]);

  // Payment completed client-side: empty the cart once, and fire Donate with the order's metaEventId (dedupes with server CAPI).
  const donated = useRef(false);
  useEffect(() => {
    if (returned !== 'succeeded' || !urlRef) return;
    clear();
  }, [returned, urlRef, clear]);
  useEffect(() => {
    if (returned !== 'succeeded' || consent !== 'granted' || donated.current || !urlRef) return;
    try {
      const p = JSON.parse(sessionStorage.getItem('act_pending') ?? 'null');
      if (p?.publicRef !== urlRef || sessionStorage.getItem('act_donate_fired') === urlRef) return;
      donated.current = true;
      const t = setTimeout(() => {
        track('Donate', { currency: p.currency, value: p.totalMinor / 100, order_id: p.publicRef }, p.metaEventId);
        sessionStorage.setItem('act_donate_fired', urlRef);
      }, 800); // let the pixel bootstrap after the full-page redirect
      return () => clearTimeout(t);
    } catch { /* ignore */ }
  }, [returned, consent, urlRef]);

  const items = res?.items ?? res?.lineItems ?? [];
  return (
    <div className="mt-8">
      {returned === 'failed' && <p role="alert" className="mb-6 rounded-xl border border-red-800/30 bg-red-50 p-4 text-sm font-medium text-red-900">Your payment did not go through and you have not been charged. <a className="underline" href="/checkout">Return to checkout</a> to try again.</p>}
      <form onSubmit={(e) => { e.preventDefault(); if (ref.trim()) lookup(ref); }} className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1"><label className="sr-only" htmlFor="ref">Donation reference</label>
          <input id="ref" className="field num uppercase" placeholder="ACT-2026-8F92A1" value={ref} onChange={(e) => setRef(e.target.value)} /></div>
        <button className="btn-primary" disabled={busy}>{busy ? 'Looking up…' : 'Find my donation'}</button>
      </form>
      {err && <p role="alert" className="err">{err}</p>}
      {res && (
        <div className="mt-8 space-y-5">
          <p className="num text-slate-warm">Reference <strong>{res.publicRef}</strong> · Payment {res.paymentStatus.toLowerCase()}</p>
          {confirming && (
            <p role="status" className="card flex items-center gap-3 p-4 text-sm font-medium text-forest">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-forest/30 border-t-forest" aria-hidden />Confirming payment…
            </p>
          )}
          {gaveUp && <p role="status" className="card p-4 text-sm text-slate-warm">We are still waiting for your bank to confirm. There is nothing more you need to do: your receipt will be emailed as soon as it arrives, and you can check back here with this reference.</p>}
          {res.paymentStatus === 'PAID' && returned === 'succeeded' && <p role="status" className="card border-forest/30 p-4 text-sm font-medium text-forest">Payment received. Jazakum Allahu khayran. Your receipt is on its way by email.</p>}
          {items.map((it, i) => {
            const f = it.fulfillment; const at = f ? STAGES.indexOf(f.status) : -1;
            return (
              <article key={i} className="card p-6">
                <h2 className="text-2xl font-semibold">{it.title ?? `Item ${i + 1}`}</h2>
                {f ? (<>
                  <ol className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
                    {STAGES.map((s, k) => <li key={s}><div className={`h-1.5 rounded-full ${k <= at ? 'bg-forest' : 'bg-forest/15'}`} /><span className={`mt-2 block ${k <= at ? 'font-semibold text-forest' : 'text-slate-warm'}`}>{LABEL[s]}</span></li>)}
                  </ol>
                  <p className="mt-4 text-slate-warm">{f.assignedDistrict && <>District: {f.assignedDistrict}. </>}{f.executedAt && <>Completed {fmt(f.executedAt)}.</>}</p>
                  <ProofMedia urls={f.proofMediaUrls} />
                </>) : <p className="mt-2 text-slate-warm">This item does not have a ritual or distribution timeline.</p>}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
