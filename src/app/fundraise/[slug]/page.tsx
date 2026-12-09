import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFundraiser, safe } from '@/lib/api';
import { formatMinor } from '@/lib/money';
import { ShareButtons } from '@/components/ShareButtons';
import { TierPicker } from '@/components/TierPicker';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { buildMetadata } from '@/lib/seo';

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const f = await safe(getFundraiser(slug));
  if (!f) return buildMetadata({ title: 'Fundraiser', description: 'This fundraiser is not available.', path: `/fundraise/${slug}`, noindex: true });
  const description = f.story.slice(0, 155);
  return buildMetadata({ title: f.title, description, path: `/fundraise/${slug}`, image: f.cause?.heroImageUrl });
}

export default async function FundraiserPage({ params }: P) {
  const { slug } = await params;
  const f = await safe(getFundraiser(slug));
  if (!f || !f.isActive) notFound();
  const pct = f.goalMinor ? Math.min(100, Math.round((f.raisedMinor / f.goalMinor) * 100)) : 0;
  return (
    <>
    <Breadcrumbs items={[{ name: 'Fundraisers', path: '/fundraise/new' }, { name: f.title, path: `/fundraise/${slug}` }]} />
    <div className="mx-auto max-w-6xl gap-12 px-4 pb-14 pt-8 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div>
        {f.inMemoryOf && <p className="font-display text-xl text-gold-deep">In loving memory of {f.inMemoryOf}</p>}
        <h1 className="mt-2 text-5xl font-semibold leading-tight md:text-6xl">{f.title}</h1>
        {f.creator?.firstName && <p className="mt-3 text-slate-warm">Organised by {f.creator.firstName}</p>}
        {f.story.split('\n\n').map((t, i) => <p key={i} className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-warm">{t}</p>)}
        {!!f.donations?.length && (
          <section className="mt-12"><h2 className="text-3xl font-semibold">Recent supporters</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {f.donations.map((d, i) => (
                <li key={i} className="flex justify-between py-3"><span>{d.donorName || 'Anonymous'}</span><span className="price font-medium">{formatMinor(d.amountMinor, d.currency)}</span></li>
              ))}
            </ul></section>
        )}
      </div>
      <div className="mt-10 space-y-6 lg:mt-0">
        <div className="card p-6">
          <p className="price font-display text-4xl font-semibold text-forest">{formatMinor(f.raisedMinor, f.goalCurrency)}</p>
          <p className="price text-slate-warm">raised of {formatMinor(f.goalMinor, f.goalCurrency)} goal</p>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-forest/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-gold" style={{ width: `${pct}%` }} /></div>
          <div className="mt-5"><ShareButtons title={f.title} /></div>
        </div>
        {f.cause && <TierPicker cause={f.cause} fundraiserSlug={f.slug} />}
      </div>
    </div>
    </>
  );
}
