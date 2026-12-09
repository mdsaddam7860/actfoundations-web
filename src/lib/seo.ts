import type { Metadata } from 'next';

export const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://actfoundations.org').replace(/\/+$/, '');
export const abs = (path: string) => (path.startsWith('http') ? path : `${SITE}${path === '/' ? '' : path}`);

/** One place to guarantee canonical + OpenGraph + Twitter on every route. `path` is site-relative (e.g. "/stories/abc"). */
export function buildMetadata(o: { title: string; description: string; path: string; image?: string | null; type?: 'website' | 'article'; noindex?: boolean }): Metadata {
  return {
    title: o.title,
    description: o.description,
    alternates: { canonical: o.path },
    openGraph: { title: o.title, description: o.description, url: o.path, type: o.type ?? 'website', siteName: 'Act Foundations', images: o.image ? [{ url: o.image }] : undefined },
    twitter: { card: o.image ? 'summary_large_image' : 'summary', title: o.title, description: o.description, images: o.image ? [o.image] : undefined },
    robots: o.noindex ? { index: false, follow: false } : undefined,
  };
}

export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: [{ name: 'Home', path: '/' }, ...items].map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
});

export const articleLd = (a: { headline: string; description: string; path: string; image?: string | null; datePublished?: string | null; dateModified?: string | null; section?: string }) => ({
  '@context': 'https://schema.org', '@type': 'Article', headline: a.headline, description: a.description,
  mainEntityOfPage: abs(a.path), ...(a.image && { image: [a.image] }),
  ...(a.datePublished && { datePublished: a.datePublished }), ...((a.dateModified ?? a.datePublished) && { dateModified: a.dateModified ?? a.datePublished }),
  ...(a.section && { articleSection: a.section }),
  author: { '@type': 'Organization', name: 'Act Foundations' },
  publisher: { '@type': 'NGO', name: 'Act Foundations', url: SITE },
});
