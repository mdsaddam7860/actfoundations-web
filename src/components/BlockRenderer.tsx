import Link from 'next/link';
import type { ReactNode } from 'react';
import type { CauseDTO, CmsBlock } from '@/lib/types';
import { ArchImage } from './ArchImage';
import { CauseArchCard } from './CauseArchCard';

const s = (v: unknown) => (typeof v === 'string' ? v : undefined);
const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
type Cta = { label?: string; href?: string };
type Pair = { value?: string; label?: string };

function CtaLink({ cta, quiet }: { cta?: Cta; quiet?: boolean }) {
  if (!cta?.label || !cta.href) return null;
  return <Link href={cta.href} className={quiet ? 'btn-quiet' : 'btn-donate'}>{cta.label}</Link>;
}
const Wrap = ({ id, children }: { id?: string; children: ReactNode }) => (
  <section id={id} className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16">{children}</section>
);

function Hero({ p }: { p: CmsBlock['props'] }) {
  const metrics = arr<Pair>(p.metrics);
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-10 pt-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div>
        <h1 className="text-5xl font-semibold leading-[1.05] md:text-7xl">{s(p.headline)}</h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-warm">{s(p.subheadline)}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <CtaLink cta={p.primaryCta as Cta} /><CtaLink cta={p.secondaryCta as Cta} quiet />
        </div>
        {metrics.length > 0 && (
          <dl className="mt-12 flex flex-wrap gap-x-10 gap-y-5 border-t border-gold/60 pt-6">
            {metrics.map((m, i) => (
              <div key={i}><dt className="sr-only">{m.label}</dt>
                <dd className="num font-display text-4xl font-semibold text-gold-deep">{m.value}</dd>
                <dd className="text-sm text-slate-warm">{m.label}</dd></div>
            ))}
          </dl>
        )}
      </div>
      <ArchImage src={s(p.imageUrl)} alt={s(p.imageAlt) ?? 'Act Foundations field team in India'} priority className="mx-auto aspect-[3/4] w-full max-w-md" />
    </section>
  );
}

function CauseGrid({ p, causes, first }: { p: CmsBlock['props']; causes: CauseDTO[]; first: boolean }) {
  const slugs = arr<string>(p.slugs);
  const tag = s(p.fundTag);
  const pool = tag ? causes.filter((c) => c.fundTag === tag) : causes;
  const list = (slugs.length ? (slugs.map((x) => pool.find((c) => c.slug === x)).filter(Boolean) as CauseDTO[]) : pool).slice(0, Number(p.limit) || 6);
  return (
    <Wrap id={first ? 'give' : undefined}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="max-w-2xl text-4xl font-semibold">{s(p.heading) ?? 'Where you can give'}</h2>
        <Link href={tag ? `/appeals?fundTag=${encodeURIComponent(tag)}` : '/appeals'} className="text-sm font-semibold text-forest underline">See all appeals</Link>
      </div>
      {list.length === 0 ? <p className="mt-6 text-slate-warm">Appeals are loading. Please refresh in a moment, or <Link href="/appeals" className="font-semibold text-forest underline">browse all appeals</Link>.</p> : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => <CauseArchCard key={c.id} cause={c} />)}
        </div>
      )}
    </Wrap>
  );
}

export function BlockRenderer({ blocks, causes }: { blocks: CmsBlock[]; causes: CauseDTO[] }) {
  let grids = 0;
  return (
    <>
      {blocks.filter((b) => b.isActive).sort((a, b) => a.order - b.order).map((b) => {
        const p = b.props;
        switch (b.type) {
          case 'HERO': return <Hero key={b.id} p={p} />;
          case 'CAUSE_GRID': return <CauseGrid key={b.id} p={p} causes={causes} first={grids++ === 0} />;
          case 'IMPACT_STATS': {
            const stats = arr<Pair>(p.stats);
            return stats.length ? (
              <Wrap key={b.id}>
                <dl className="grid gap-8 border-y border-gold/60 py-10 sm:grid-cols-2 lg:grid-cols-4">
                  {stats.map((x, i) => (
                    <div key={i}><dd className="num font-display text-5xl font-semibold text-gold-deep">{x.value}</dd><dt className="mt-1 text-slate-warm">{x.label}</dt></div>
                  ))}
                </dl>
              </Wrap>
            ) : null;
          }
          case 'RICH_TEXT': return (
            <Wrap key={b.id}><div className="max-w-2xl">
              {s(p.heading) && <h2 className="text-4xl font-semibold">{s(p.heading)}</h2>}
              {(s(p.body) ?? '').split('\n\n').map((t, i) => <p key={i} className="mt-4 text-lg leading-relaxed text-slate-warm">{t}</p>)}
            </div></Wrap>
          );
          case 'FAQ': return (
            <Wrap key={b.id}>
              <h2 className="text-4xl font-semibold">{s(p.heading) ?? 'Questions donors ask'}</h2>
              <div className="mt-8 max-w-3xl divide-y divide-line border-y border-line">
                {arr<{ q: string; a: string }>(p.items).map((f, i) => (
                  <details key={i} className="group py-4"><summary className="cursor-pointer list-none text-lg font-medium text-ink-2">{f.q}</summary>
                    <p className="mt-3 leading-relaxed text-slate-warm">{f.a}</p></details>
                ))}
              </div>
            </Wrap>
          );
          case 'COMPLIANCE_DOCS': return (
            <Wrap key={b.id}>
              <h2 className="text-4xl font-semibold">{s(p.heading) ?? 'Registration and disclosures'}</h2>
              {s(p.note) && <p className="mt-3 max-w-2xl text-slate-warm">{s(p.note)}</p>}
              <ul className="mt-6 grid gap-4 sm:grid-cols-2">
                {arr<{ title: string; description?: string; href?: string }>(p.items).map((d, i) => (
                  <li key={i} className="card p-5"><p className="font-semibold">{d.title}</p><p className="mt-1 text-sm text-slate-warm">{d.description}</p>
                    {d.href && <Link href={d.href} className="mt-3 inline-block text-sm font-semibold text-forest underline">View document</Link>}</li>
                ))}
              </ul>
            </Wrap>
          );
          case 'CTA_BANNER': return (
            <Wrap key={b.id}><div className="rounded-3xl bg-forest p-10 text-sand">
              <h2 className="max-w-xl text-4xl font-semibold !text-sand">{s(p.heading)}</h2>
              <p className="mt-3 max-w-xl text-sand/85">{s(p.body)}</p>
              <div className="mt-6 [&_a]:bg-gold [&_a]:text-ink"><CtaLink cta={p.cta as Cta} /></div>
            </div></Wrap>
          );
          default: return null;
        }
      })}
    </>
  );
}
