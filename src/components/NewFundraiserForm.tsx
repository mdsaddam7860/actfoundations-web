'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ApiError, createFundraiser, getCauses } from '@/lib/api';
import { toMinor } from '@/lib/money';
import { CURRENCIES, type CauseDTO, type Currency } from '@/lib/types';
import { useCart } from '@/lib/cart';

export function NewFundraiserForm() {
  const { currency } = useCart();
  const [token, setToken] = useState<string | null>(null);
  const [causes, setCauses] = useState<CauseDTO[]>([]);
  const [f, setF] = useState({ causeId: '', title: '', inMemoryOf: '', story: '', goal: '', goalCurrency: currency as Currency });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [slug, setSlug] = useState<string | null>(null);

  useEffect(() => {
    setToken(sessionStorage.getItem('act_donor_token'));
    getCauses().then((d) => setCauses(d.causes.filter((c) => !c.requiresRitualData))).catch(() => {});
  }, []);

  if (slug) return (
    <div className="card mt-8 p-6"><h2 className="text-2xl font-semibold">Your fundraiser is live</h2>
      <Link href={`/fundraise/${slug}`} className="btn-primary mt-4">View and share it</Link></div>
  );
  if (!token) return (
    <div className="card mt-8 p-6"><p>Please sign in so we can attach the fundraiser to your account.</p>
      <Link href="/portal" className="btn-primary mt-4">Sign in with email</Link></div>
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    const goalMinor = toMinor(f.goal);
    if (!f.causeId || f.title.trim().length < 3 || f.story.trim().length < 20 || !goalMinor) { setErr('Choose a cause, add a title, a story of at least a couple of sentences, and a goal amount.'); return; }
    setBusy(true);
    try {
      const r = await createFundraiser(token!, { causeId: f.causeId, title: f.title.trim(), inMemoryOf: f.inMemoryOf.trim() || undefined, story: f.story.trim(), goalCurrency: f.goalCurrency, goalMinor });
      setSlug(r.slug);
    } catch (x) {
      if (x instanceof ApiError && x.status === 401) { sessionStorage.removeItem('act_donor_token'); setToken(null); }
      else setErr(x instanceof ApiError ? x.message : 'Could not create your fundraiser. Please try again.');
    } finally { setBusy(false); }
  }
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  return (
    <form onSubmit={submit} className="mt-8 space-y-5">
      <div><label className="label" htmlFor="c">Cause</label>
        <select id="c" className="field" value={f.causeId} onChange={(e) => set('causeId', e.target.value)}><option value="">Select…</option>{causes.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></div>
      <div><label className="label" htmlFor="t">Title</label><input id="t" className="field" value={f.title} onChange={(e) => set('title', e.target.value)} /></div>
      <div><label className="label" htmlFor="m">In memory of (optional)</label><input id="m" className="field" value={f.inMemoryOf} onChange={(e) => set('inMemoryOf', e.target.value)} /></div>
      <div><label className="label" htmlFor="s">Your story</label><textarea id="s" rows={6} className="field" value={f.story} onChange={(e) => set('story', e.target.value)} /></div>
      <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
        <div><label className="label" htmlFor="g">Goal</label><input id="g" inputMode="decimal" className="field num" value={f.goal} onChange={(e) => set('goal', e.target.value.replace(/[^\d.,]/g, ''))} /></div>
        <div><label className="label" htmlFor="gc">Currency</label><select id="gc" className="field" value={f.goalCurrency} onChange={(e) => set('goalCurrency', e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></div>
      </div>
      {err && <p role="alert" className="err">{err}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating…' : 'Create fundraiser'}</button>
    </form>
  );
}
