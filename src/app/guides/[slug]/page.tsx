import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getGuides, safe } from '@/lib/api';
import { buildMetadata } from '@/lib/seo';
import { ArticlePage } from '@/components/ArticleViews';

type P = { params: Promise<{ slug: string }> };
const find = async (slug: string) => (await safe(getGuides()))?.find((g) => g.slug === slug) ?? null;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params; const g = await find(slug);
  if (!g) return buildMetadata({ title: 'Guide not found', description: 'This guide is not available.', path: `/guides/${slug}`, noindex: true });
  return buildMetadata({ title: g.seoTitle ?? g.title, description: g.seoDescription ?? g.excerpt, path: `/guides/${slug}`, image: g.coverImageUrl, type: 'article' });
}
export default async function GuidePage({ params }: P) {
  const { slug } = await params; const g = await find(slug);
  if (!g) notFound();
  return <ArticlePage base="guides" label="Guides" a={{ ...g, coverImageUrl: g.coverImageUrl }} />;
}
