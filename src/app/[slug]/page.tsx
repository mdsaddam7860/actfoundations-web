import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCause, getCauses, getPage, safe } from '@/lib/api';
import { buildMetadata } from '@/lib/seo';
import { BlockRenderer } from '@/components/BlockRenderer';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { ProgramPage, programMetadata } from '@/components/ProgramPage';

type P = { params: Promise<{ slug: string }> };

/** Any published cause without a dedicated route, else any CMS page by slug. Dedicated static routes always win over this. */
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  if (await safe(getCause(slug))) return programMetadata(slug, 'Give with Act Foundations', 'Give to families in India with proof of distribution.');
  const page = await safe(getPage(slug));
  if (page) return buildMetadata({ title: page.seoTitle ?? page.title, description: page.seoDescription ?? `${page.title} | Act Foundations`, path: `/${slug}` });
  return buildMetadata({ title: 'Page not found', description: 'This page is not available.', path: `/${slug}`, noindex: true });
}

export default async function CatchAll({ params }: P) {
  const { slug } = await params;
  if (await safe(getCause(slug))) return <ProgramPage slug={slug} strict />;
  const page = await safe(getPage(slug));
  if (!page) notFound();
  const data = await safe(getCauses());
  return (
    <>
      <Breadcrumbs items={[{ name: page.title, path: `/${slug}` }]} />
      <BlockRenderer blocks={page.blocks} causes={data?.causes ?? []} />
    </>
  );
}
