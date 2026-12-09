'use client';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { isValidPhoneNumber, parsePhoneNumberFromString } from 'libphonenumber-js';
import { ApiError, cancelSubscription, currentFiscalYear, donorDonations, donorSubscriptions, downloadReceipt, downloadStatement, requestOtp, resendReceipt, verifyOtp } from '@/lib/api';
import type { DonationOrderDTO } from '@/lib/types';
import { formatMinor } from '@/lib/money';
import { ProofMedia } from './ProofMedia';

// Session lives in sessionStorage (cleared when the tab closes). The contract has no donor refresh endpoint,
// so an expired token (401) sends the donor back to sign in again.
const KEY = 'act_donor_token';

export function PortalClient() {
  const qs = useSearchParams();
  const [email, setEmail] = useState(qs.get('email') ?? '');
  const [code, setCode] = useState(qs.get('code') ?? '');
  const [phone, setPhone] = useState('');
  const fys = [currentFiscalYear(), currentFiscalYear(new Date(Date.UTC(new Date().getUTCFullYear() - 1, new Date().getUTCMonth(), 1)))];
  const [fy, setFy] = useState(fys[0]);
  const [sent, setSent] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [orders, setOrders] = useState<DonationOrderDTO[]>([]);
  const [subs, setSubs] = useState<DonationOrderDTO[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signOut = useCallback((m?: string) => { sessionStorage.removeItem(KEY); setToken(null); setOrders([]); setSubs([]); if (m) setMsg(m); }, []);
  const load = useCallback(async (t: string) => {
    try { const [o, s] = await Promise.all([donorDonations(t), donorSubscriptions(t)]); setOrders(o); setSubs(s); }
    catch (e) { if (e instanceof ApiError && e.status === 401) signOut('Your session expired. Please sign in again.'); else setMsg('Could not load your donations.'); }
  }, [signOut]);

  const verify = useCallback(async (em: string, cd: string) => {
    setBusy(true); setMsg(null);
    try { const s = await verifyOtp(em, cd); sessionStorage.setItem(KEY, s.accessToken); setToken(s.accessToken); history.replaceState(null, '', '/portal'); await load(s.accessToken); }
    catch (e) { setMsg(e instanceof ApiError && e.status === 401 ? 'That code is incorrect or has expired.' : 'Could not sign you in. Please try again.'); }
    finally { setBusy(false); }
  }, [load]);

  useEffect(() => {
    const saved = sessionStorage.getItem(KEY);
    if (saved) { setToken(saved); load(saved); }
    else if (qs.get('email') && qs.get('code')) verify(qs.get('email')!, qs.get('code')!); // magic link
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    const p = phone.trim();
    if (p && !(p.startsWith('+') && isValidPhoneNumber(p))) { setMsg('Enter your WhatsApp number with country code, e.g. +44 7700 900123, or leave it blank.'); return; }
    setBusy(true);
    try { await requestOtp(email.trim(), p ? parsePhoneNumberFromString(p)?.number : undefined); setSent(true); setMsg('We emailed you a 6-digit code and a sign-in link (also on WhatsApp if you added a number). It is valid for 10 minutes.'); }
    catch (x) { setMsg(x instanceof ApiError && x.status === 429 ? 'Too many attempts. Please wait a minute and try again.' : 'Could not send the code. Check your email address.'); }
    finally { setBusy(false); }
  }
  async function receipt(ref: string) {
    try { const url = await downloadReceipt(token!, ref); window.open(url, '_blank'); } catch { setMsg('Could not download the receipt.'); }
  }
  async function statement() {
    try { const url = await downloadStatement(token!, fy); window.open(url, '_blank'); } catch (e) { setMsg(e instanceof ApiError ? e.message : 'Could not download the statement.'); }
  }
  async function cancel(subId: string) {
    if (!confirm('Cancel this monthly donation?')) return;
    try { await cancelSubscription(token!, subId); setMsg('Your monthly donation has been cancelled.'); load(token!); } catch { setMsg('Could not cancel. Please try again.'); }
  }

  if (!token) return (
    <div className="mt-6 max-w-md">
      <p className="text-lg text-slate-warm">Sign in with your email. No password needed.</p>
      <form onSubmit={sent ? (e) => { e.preventDefault(); verify(email.trim(), code.trim()); } : sendCode} className="mt-6 space-y-4">
        <div><label className="label" htmlFor="em">Email</label><input id="em" type="email" autoComplete="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {!sent && <div><label className="label" htmlFor="ph">WhatsApp number (optional)</label><input id="ph" type="tel" inputMode="tel" autoComplete="tel" placeholder="+44 7700 900123" className="field num" value={phone} onChange={(e) => setPhone(e.target.value)} /><p className="hint">Add it to also receive your code on WhatsApp.</p></div>}
        {sent && <div><label className="label" htmlFor="cd">6-digit code</label><input id="cd" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required className="field num tracking-widest" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></div>}
        {msg && <p role="status" className="text-sm text-slate-warm">{msg}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : sent ? 'Sign in' : 'Email me a code'}</button>
      </form>
    </div>
  );

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between"><p className="text-slate-warm">Your donations</p><button className="text-sm underline" onClick={() => signOut()}>Sign out</button></div>
      {msg && <p role="status" className="mt-3 text-sm font-medium text-forest">{msg}</p>}
      <section className="card mt-8 flex flex-wrap items-end gap-4 p-5">
        <div><label className="label" htmlFor="fy">Annual statement</label><select id="fy" className="field num" value={fy} onChange={(e) => setFy(e.target.value)}>{fys.map((f) => <option key={f}>{f}</option>)}</select></div>
        <button className="btn-quiet" onClick={statement}>Download consolidated statement</button>
      </section>
      {subs.length > 0 && (
        <section className="mt-8"><h2 className="text-3xl font-semibold">Monthly giving</h2>
          <ul className="mt-4 space-y-3">{subs.map((s) => (
            <li key={s.id} className="card flex items-center justify-between gap-4 p-5">
              <span><span className="price font-semibold">{formatMinor(s.totalMinor, s.currency)}</span> / month<span className="block text-sm text-slate-warm">{s.publicRef}</span></span>
              {s.gatewaySubId && <button className="btn-quiet" onClick={() => cancel(s.gatewaySubId!)}>Cancel</button>}
            </li>))}</ul></section>
      )}
      <section className="mt-10"><h2 className="text-3xl font-semibold">History</h2>
        {orders.length === 0 ? <p className="mt-4 text-slate-warm">No donations found for this email yet.</p> : (
          <ul className="mt-4 space-y-5">{orders.map((o) => (
            <li key={o.id} className="card p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="num font-semibold">{o.publicRef}</span>
                <span className="price font-semibold text-forest">{formatMinor(o.totalMinor, o.currency)}{o.currency !== 'INR' && o.inrEquivalentMinor ? <span className="ml-2 text-sm font-normal text-slate-warm">≈ {formatMinor(o.inrEquivalentMinor, 'INR')}</span> : null}</span>
              </div>
              <p className="num text-sm text-slate-warm">{new Date(o.createdAt).toLocaleDateString('en-GB', { dateStyle: 'medium' })} · {o.paymentStatus.toLowerCase()}{o.complianceRecord?.receiptSerialNumber && ` · Receipt ${o.complianceRecord.receiptSerialNumber}`}</p>
              {o.lineItems.map((li) => li.fulfillment && (
                <div key={li.id} className="mt-3 border-t border-line pt-3 text-sm"><span className="font-medium">{li.fundTag.charAt(0) + li.fundTag.slice(1).toLowerCase()}</span> · {li.fulfillment.status.replace('_', ' ').toLowerCase()}
                  <ProofMedia urls={li.fulfillment.proofMediaUrls} /></div>
              ))}
              {o.paymentStatus === 'PAID' && (
                <div className="mt-4 flex gap-3"><button className="btn-quiet" onClick={() => receipt(o.publicRef)}>Download receipt</button>
                  <button className="btn-quiet" onClick={async () => { try { await resendReceipt(token, o.publicRef); setMsg('Receipt sent to your email.'); } catch { setMsg('Could not resend the receipt.'); } }}>Email it to me</button></div>
              )}
            </li>))}</ul>
        )}
      </section>
    </div>
  );
}
