import type { Metadata } from 'next';
import Link from 'next/link';
import { getCauses, getFundTags, safe } from '@/lib/api';
import { buildMetadata } from '@/lib/seo';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CauseArchCard } from '@/components/CauseArchCard';

export const metadata: Metadata = buildMetadata({ title: 'Appeals: give to families in India', description: 'Browse every active appeal: Zakat, Qurbani, Aqiqah, water, orphans and more. Each gift comes with proof.', path: '/appeals' });

const titleCase = (c: string) => c.toLowerCase().replace(/[_-]+/g, ' ').replace(/\b\w/g, (x) => x.toUpperCase());

export default async function Appeals({ searchParams }: { searchParams: Promise<{ fundTag?: string }> }) {
  const { fundTag } = await searchParams;
  const [data, tags] = await Promise.all([safe(getCauses()), safe(getFundTags(false))]);
  const causes = data?.causes ?? [];
  const label = new Map((tags ?? []).map((t) => [t.code, t.label ?? t.name ?? titleCase(t.code)]));
  // Filter chips come from the live data, so new fund tags added in Admin appear without a deploy.
  const codes = [...new Set(causes.map((c) => c.fundTag))];
  const shown = fundTag ? causes.filter((c) => c.fundTag === fundTag) : causes;
  const chip = (active: boolean) => `rounded-full border px-4 py-2 text-sm font-medium ${active ? 'border-forest bg-forest text-sand' : 'border-forest/25 text-forest hover:bg-sand-2'}`;
  return (
    <>
      <Breadcrumbs items={[{ name: 'Appeals', path: '/appeals' }]} />
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-8">
        <h1 className="text-5xl font-semibold md:text-6xl">{fundTag ? label.get(fundTag) ?? titleCase(fundTag) : 'All appeals'}</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-warm">Every appeal is delivered by our own teams in India and documented with photo or video proof.</p>
        {codes.length > 1 && (
          <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter by fund">
            <Link href="/appeals" className={chip(!fundTag)} aria-current={!fundTag ? 'page' : undefined}>All</Link>
            {codes.map((c) => <Link key={c} href={`/appeals?fundTag=${encodeURIComponent(c)}`} className={chip(fundTag === c)} aria-current={fundTag === c ? 'page' : undefined}>{label.get(c) ?? titleCase(c)}</Link>)}
          </div>
        )}
        {!data ? <p className="card mt-10 p-8 text-slate-warm">Appeals are temporarily unavailable. Please try again in a moment.</p>
          : shown.length === 0 ? <p className="card mt-10 p-8 text-slate-warm">There are no active appeals here right now. <Link href="/appeals" className="font-semibold text-forest underline">See all appeals</Link>.</p>
          : <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{shown.map((c, i) => <CauseArchCard key={c.id} cause={c} priority={i === 0} />)}</div>}
      </div>
    </>
  );
}
