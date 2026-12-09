import type { Metadata } from 'next';
import { getCause, getNisab, safe } from '@/lib/api';
import { ZakatCalculator } from '@/components/ZakatCalculator';
import { TrackViewContent } from '@/components/TrackViewContent';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { buildMetadata } from '@/lib/seo';

const SLUG = 'zakat-in-india';

export async function generateMetadata(): Promise<Metadata> {
  const c = await safe(getCause(SLUG));
  const title = c?.seoTitle ?? 'Pay Zakat in India: calculator and 100% Zakat policy';
  const description = c?.seoDescription ?? 'Calculate Zakat al-Mal against the Nisab and give it to eligible families in India.';
  return buildMetadata({ title, description, path: `/${SLUG}`, image: c?.heroImageUrl });
}

export default async function ZakatPage() {
  const [cause, nisab] = await Promise.all([safe(getCause(SLUG)), safe(getNisab())]);
  return (
    <>
    <Breadcrumbs items={[{ name: 'Zakat in India', path: `/${SLUG}` }]} />
    <div className="mx-auto max-w-6xl gap-12 px-4 pb-14 pt-8 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {cause && <TrackViewContent id={cause.id} name={cause.title} category="ZAKAT" />}
      <div>
        <h1 className="text-5xl font-semibold leading-tight md:text-6xl">Pay your Zakat with confidence</h1>
        <p className="mt-5 text-lg leading-relaxed text-slate-warm">
          Work out what you owe in a few steps, then add it to your donation. Zakat is tagged as Zakat on your receipt and kept separate from other giving.
        </p>
        <div className="card mt-8 border-gold/60 p-6">
          <h2 className="text-2xl font-semibold">Our 100% Zakat policy</h2>
          {/* Copy to be approved by the Shariah board / compliance before launch. */}
          <p className="mt-2 text-slate-warm">Your Zakat goes to eligible recipients in India. Our operating costs are never taken from Zakat funds.</p>
        </div>
        <p className="mt-6 text-sm text-slate-warm">Zakat al-Fitr (Fitrana) for Ramadan is on the <a className="font-semibold text-forest underline" href="/ramadan-in-india">Ramadan page</a>.</p>
      </div>
      <div className="mt-10 lg:mt-0"><ZakatCalculator cause={cause} nisab={nisab} /></div>
    </div>
    </>
  );
}
