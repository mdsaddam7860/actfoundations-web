import Link from 'next/link';
import { breadcrumbLd } from '@/lib/seo';
import { JsonLd } from './JsonLd';

/** Visible breadcrumb trail plus BreadcrumbList JSON-LD. `items` excludes Home; the last item is the current page. */
export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  return (
    <>
      <JsonLd data={breadcrumbLd(items)} />
      <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl px-4 pt-6 text-sm text-slate-warm">
        <ol className="flex flex-wrap items-center gap-x-2">
          <li><Link href="/" className="hover:underline">Home</Link></li>
          {items.map((it, i) => (
            <li key={it.path} className="flex items-center gap-2">
              <span aria-hidden>/</span>
              {i === items.length - 1 ? <span aria-current="page" className="font-medium text-ink-2">{it.name}</span> : <Link href={it.path} className="hover:underline">{it.name}</Link>}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
