import Link from 'next/link';
import { articleLd, abs } from '@/lib/seo';
import { ArchImage } from './ArchImage';
import { Breadcrumbs } from './Breadcrumbs';
import { JsonLd } from './JsonLd';

export interface ArticleItem {
  slug: string; title: string; excerpt: string; body: string; coverImageUrl?: string | null;
  publishedAt?: string | null; updatedAt?: string | null; indianState?: string;
}
const date = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { dateStyle: 'long' }) : null);
const altFor = (a: ArticleItem) => (a.indianState ? `${a.title}${a.title.includes(a.indianState) ? '' : `, ${a.indianState}`}, India` : `${a.title}, Act Foundations`);

export function ArticleList({ heading, intro, base, items, emptyText }: { heading: string; intro: string; base: 'stories' | 'guides'; items: ArticleItem[] | null; emptyText: string }) {
  return (
    <>
      <Breadcrumbs items={[{ name: heading, path: `/${base}` }]} />
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-8">
        <h1 className="text-5xl font-semibold md:text-6xl">{heading}</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-warm">{intro}</p>
        {!items?.length ? <p className="card mt-10 p-8 text-slate-warm">{items === null ? 'This section is temporarily unavailable. Please try again shortly.' : emptyText}</p> : (
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((a, i) => (
              <li key={a.slug}>
                <Link href={`/${base}/${a.slug}`} className="card group flex h-full flex-col overflow-hidden p-4 transition-shadow hover:shadow-md">
                  <ArchImage src={a.coverImageUrl} alt={altFor(a)} priority={i === 0} className="aspect-[5/6] w-full" sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 92vw" />
                  <div className="flex flex-1 flex-col px-1 pb-1 pt-4">
                    {a.indianState && <p className="text-sm font-medium text-forest-700">{a.indianState}, India</p>}
                    <h2 className="mt-1 text-2xl font-semibold leading-snug">{a.title}</h2>
                    <p className="mt-2 line-clamp-3 text-sm text-slate-warm">{a.excerpt}</p>
                    {date(a.publishedAt) && <p className="num mt-auto pt-4 text-xs text-slate-warm">{date(a.publishedAt)}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

export function ArticlePage({ base, label, a }: { base: 'stories' | 'guides'; label: string; a: ArticleItem }) {
  const path = `/${base}/${a.slug}`;
  return (
    <>
      <Breadcrumbs items={[{ name: label, path: `/${base}` }, { name: a.title, path }]} />
      <JsonLd data={articleLd({ headline: a.title, description: a.excerpt, path, image: a.coverImageUrl ? abs(a.coverImageUrl) : null, datePublished: a.publishedAt, dateModified: a.updatedAt, section: label })} />
      <article className="mx-auto max-w-3xl px-4 pb-20 pt-8">
        <h1 className="text-5xl font-semibold leading-tight md:text-6xl">{a.title}</h1>
        <p className="num mt-4 text-slate-warm">{[a.indianState && `${a.indianState}, India`, date(a.publishedAt)].filter(Boolean).join(' · ')}</p>
        {a.coverImageUrl && <ArchImage src={a.coverImageUrl} alt={altFor(a)} priority className="mx-auto mt-8 aspect-[4/5] w-full max-w-md" sizes="(min-width:768px) 28rem, 92vw" />}
        <div className="mt-10">{a.body.split(/\n{2,}/).map((p, i) => <p key={i} className="mt-5 text-lg leading-relaxed text-ink-2">{p}</p>)}</div>
        <div className="card mt-14 flex flex-wrap items-center justify-between gap-4 p-6">
          <p className="font-display text-2xl font-semibold">Give where it is needed most.</p>
          <div className="flex gap-3"><Link href="/appeals" className="btn-donate">See appeals</Link><Link href="/track" className="btn-quiet">Track proof</Link></div>
        </div>
      </article>
    </>
  );
}
