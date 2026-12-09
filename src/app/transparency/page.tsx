import type { Metadata } from 'next';
import { currentFiscalYear, getCauses, getPage, getTransparency, safe } from '@/lib/api';
import { BlockRenderer } from '@/components/BlockRenderer';
import { formatMinor } from '@/lib/money';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Transparency, fund utilisation and FCRA disclosures',
  description: 'See how donations are used, our administrative expense ratio against the FCRA cap, and our registrations in India.',
  path: '/transparency',
});

export default async function Transparency() {
  const fy = currentFiscalYear();
  const [t, page, causes] = await Promise.all([safe(getTransparency(fy)), safe(getPage('transparency')), safe(getCauses())]);
  return (
    <>
      <Breadcrumbs items={[{ name: 'Transparency', path: '/transparency' }]} />
      <div className="mx-auto max-w-6xl px-4 pt-8">
        <h1 className="text-5xl font-semibold md:text-6xl">Where every rupee goes</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-warm">Figures for the financial year {fy}. We deliver relief directly through our own teams in India.</p>
        {t ? (
          <dl className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card p-6"><dt className="text-sm text-slate-warm">Donations received</dt><dd className="price mt-2 font-display text-3xl font-semibold text-gold-deep">{formatMinor(t.totalDonationsInrMinor, 'INR')}</dd></div>
            <div className="card p-6"><dt className="text-sm text-slate-warm">Number of donations</dt><dd className="num mt-2 font-display text-3xl font-semibold text-gold-deep">{t.totalDonationsCount.toLocaleString('en-IN')}</dd></div>
            <div className="card p-6"><dt className="text-sm text-slate-warm">Administrative expense ratio</dt>
              <dd className="num mt-2 font-display text-3xl font-semibold text-gold-deep">{t.fcraAdminExpenseRatioPct}%</dd>
              <dd className="mt-3"><div className="h-2 overflow-hidden rounded-full bg-forest/10" role="img" aria-label={`${t.fcraAdminExpenseRatioPct}% of the ${t.fcraAdminCapPct}% FCRA cap`}><div className={`h-full ${t.isWithinFcraCap ? 'bg-forest-700' : 'bg-red-700'}`} style={{ width: `${Math.min(100, (t.fcraAdminExpenseRatioPct / (t.fcraAdminCapPct || 20)) * 100)}%` }} /></div></dd>
              <dd className="mt-1 text-sm text-slate-warm">Statutory cap {t.fcraAdminCapPct}% · {t.isWithinFcraCap ? 'within cap' : 'above cap'}</dd></div>
            <div className="card p-6"><dt className="text-sm text-slate-warm">Execution model</dt><dd className="mt-2 font-display text-2xl font-semibold text-forest">{t.directExecutionOnly ? 'Direct execution only' : 'Mixed'}</dd></div>
          </dl>
        ) : <p className="card mt-10 p-6 text-slate-warm">Live figures are temporarily unavailable. Please check back shortly.</p>}
      </div>
      {page && <BlockRenderer blocks={page.blocks} causes={causes?.causes ?? []} />}
    </>
  );
}
