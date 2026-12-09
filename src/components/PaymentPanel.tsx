'use client';
import { useMemo, useState } from 'react';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import type { IntentResponse } from '@/lib/types';
import { formatMinor } from '@/lib/money';

// Webhooks are authoritative for PAID. After the client-side success we land on /track, which polls until the webhook lands.
const trackUrl = (ref: string) => `${location.origin}/track?ref=${encodeURIComponent(ref)}`;

function StripeForm({ intent }: { intent: IntentResponse }) {
  const stripe = useStripe(); const elements = useElements();
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  async function pay(e: React.FormEvent) {
    e.preventDefault(); if (!stripe || !elements) return;
    setBusy(true); setErr(null);
    const { error } = await stripe.confirmPayment({ elements, confirmParams: { return_url: trackUrl(intent.publicRef) } });
    if (error) { setErr(error.message ?? 'Payment could not be completed.'); setBusy(false); }
  }
  return (
    <form onSubmit={pay} className="space-y-5">
      <PaymentElement />
      {err && <p role="alert" className="err">{err}</p>}
      <button className="btn-donate w-full" disabled={!stripe || busy}>{busy ? 'Processing…' : `Pay ${formatMinor(intent.totalMinor, intent.currency)}`}</button>
    </form>
  );
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((res) => {
    if (window.Razorpay) return res(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = () => res(true); s.onerror = () => res(false);
    document.body.appendChild(s);
  });
}

function RazorpayButton({ intent, prefill }: { intent: IntentResponse; prefill: { name: string; email: string; contact?: string } }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  async function open() {
    setBusy(true); setErr(null);
    if (!(await loadRazorpay())) { setErr('Could not load the payment window. Check your connection and try again.'); setBusy(false); return; }
    const rzp = new window.Razorpay({
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID, order_id: intent.gatewayOrderId, amount: intent.totalMinor, currency: intent.currency,
      name: 'Act Foundations', description: intent.publicRef, prefill, notes: { publicRef: intent.publicRef, metaEventId: intent.metaEventId }, theme: { color: '#14532D' },
      // The webhook is the source of truth for PAID; this only moves the donor to the confirmation page.
      handler: () => { location.href = `${trackUrl(intent.publicRef)}&redirect_status=succeeded`; },
      modal: { ondismiss: () => { setBusy(false); setErr('The payment window was closed. Your order is saved, so you can try again without being charged twice.'); } },
    });
    rzp.on?.('payment.failed', (r: { error?: { description?: string } }) => { setErr(r.error?.description ?? 'Payment failed.'); setBusy(false); });
    rzp.open();
  }
  return (
    <div className="space-y-4">
      <p className="text-slate-warm">Pay with UPI, cards or net banking.</p>
      {err && <p role="alert" className="err">{err}</p>}
      <button className="btn-donate w-full" disabled={busy} onClick={open}>{busy ? 'Opening…' : `Pay ${formatMinor(intent.totalMinor, intent.currency)}`}</button>
    </div>
  );
}

export function PaymentPanel({ intent, prefill, onEdit }: { intent: IntentResponse; prefill: { name: string; email: string; contact?: string }; onEdit: () => void }) {
  const stripePromise = useMemo(() => (process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) : null), []);
  return (
    <section className="card p-6" aria-labelledby="pay-h">
      <div className="flex items-center justify-between">
        <h2 id="pay-h" className="text-2xl font-semibold">Payment</h2>
        <button className="text-sm underline" onClick={onEdit}>Edit details</button>
      </div>
      <p className="num mt-1 text-sm text-slate-warm">Reference {intent.publicRef}</p>
      <div className="mt-6">
        {intent.gateway === 'STRIPE' && intent.clientSecret && stripePromise ? (
          <Elements stripe={stripePromise} options={{ clientSecret: intent.clientSecret, appearance: { theme: 'flat', variables: { colorPrimary: '#14532D', fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif', borderRadius: '12px' } } }}>
            <StripeForm intent={intent} />
          </Elements>
        ) : intent.gateway === 'RAZORPAY' ? <RazorpayButton intent={intent} prefill={prefill} />
          : <p className="text-slate-warm">This order is set up for bank transfer. Our team will email you the wire details and your reference {intent.publicRef}.</p>}
      </div>
    </section>
  );
}
