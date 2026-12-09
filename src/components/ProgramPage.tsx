import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCause, safe } from '@/lib/api';
import { buildMetadata } from '@/lib/seo';
import { ArchImage } from './ArchImage';
import { Breadcrumbs } from './Breadcrumbs';
import { Countdown } from './Countdown';
import { TierPicker } from './TierPicker';
import { TrackViewContent } from './TrackViewContent';

export async function programMetadata(slug: string, title: string, description: string): Promise<Metadata> {
  const c = await safe(getCause(slug));
  const t = c?.seoTitle ?? c?.title ?? title;
  const d = c?.seoDescription ?? c?.subtitle ?? (c?.description ? c.description.slice(0, 155) : description);
  return buildMetadata({ title: t, description: d, path: `/${slug}`, image: c?.heroImageUrl });
}

const DUA_RULES: Record<string, string[]> = {
  QURBANI: ['Enter one name per line. For a share, one name per share is usual.', 'Names are given to our coordinator in India and recited at the time of the sacrifice.', 'Please write names as you want them read. You can use first names only.'],
  AQIQAH: ['Enter the child’s name first, then any family names, one per line.', 'Traditional guidance is two shares for a boy and one for a girl. Choose the option that matches.', 'Names are recited at the time of the sacrifice.'],
};

const GENERIC_RULES = ['Enter the names you want remembered, one per line.', 'Names are passed to our team in India and noted in the distribution record for your gift (for example on a plaque).', 'Tell us your preferred state or any special instructions at checkout.'];

export async function ProgramPage({ slug, strict = false, heading }: { slug: string; strict?: boolean; heading?: string }) {
  const cause = await safe(getCause(slug));
  if (!cause && strict) notFound();
  if (!cause) return (
    <div className="mx-auto max-w-2xl px-4 py-24"><h1 className="text-5xl font-semibold">{heading ?? 'This program'}</h1>
      <p className="mt-4 text-lg text-slate-warm">We cannot load this page right now. Please try again in a moment.</p><Link href="/" className="btn-primary mt-6">Back to home</Link></div>
  );
  const rules = DUA_RULES[cause.fundTag] ?? (cause.requiresRitualData ? GENERIC_RULES : undefined);
  const pct = cause.maxSlotCapacity ? Math.min(100, Math.round((cause.soldSlots / cause.maxSlotCapacity) * 100)) : null;
  return (
    <>
    <Breadcrumbs items={[{ name: 'Appeals', path: '/appeals' }, { name: cause.title, path: `/${slug}` }]} />
    <div className="mx-auto max-w-6xl px-4 pb-14 pt-8">
      <TrackViewContent id={cause.id} name={cause.title} category={cause.fundTag} />
      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <h1 className="text-5xl font-semibold leading-tight md:text-6xl">{cause.title}</h1>
          {cause.subtitle && <p className="mt-3 text-xl text-forest-700">{cause.subtitle}</p>}
          {(cause.hijriLabel || cause.gregorianLabel) && (
            <p className="num mt-4 inline-block rounded-full border border-gold bg-gold/15 px-4 py-1.5 text-sm font-medium text-gold-deep">{[cause.hijriLabel, cause.gregorianLabel].filter(Boolean).join(' · ')}</p>
          )}
          {cause.description.split('\n\n').map((t, i) => <p key={i} className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-warm">{t}</p>)}
          <ArchImage src={cause.heroImageUrl} alt={`${cause.title} in ${cause.targetIndianState || 'India'}, India`} className="mt-8 aspect-[4/3] w-full max-w-xl" sizes="(min-width:1024px) 45vw, 90vw" />
        </div>
        <div className="space-y-6 lg:sticky lg:top-24">
          {cause.istCutoffAt && !cause.isCutoffPassed && <div className="card p-6"><Countdown cutoffIso={cause.istCutoffAt} /></div>}
          {cause.maxSlotCapacity && (
            <div className="card p-6">
              <div className="num flex justify-between text-sm"><span className="font-medium">Slots booked</span><span>{cause.soldSlots} of {cause.maxSlotCapacity}</span></div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-forest/10" role="progressbar" aria-valuenow={pct ?? 0} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-forest" style={{ width: `${pct}%` }} /></div>
              {typeof cause.remainingSlots === 'number' && <p className="num mt-2 text-sm text-slate-warm">{cause.remainingSlots} remaining</p>}
            </div>
          )}
          <TierPicker cause={cause} />
        </div>
      </div>
      {rules && (
        <section className="mt-16 max-w-3xl" aria-labelledby="dua-rules">
          <h2 id="dua-rules" className="text-3xl font-semibold">How names and instructions work</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-warm">{rules.map((r) => <li key={r}>{r}</li>)}</ul>
          <p className="mt-4 text-slate-warm">After the sacrifice you receive photo or video proof. <Link href="/track" className="font-semibold text-forest underline">Track your order</Link>.</p>
        </section>
      )}
    </div>
    </>
  );
}
