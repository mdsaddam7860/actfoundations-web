import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getStories, safe } from '@/lib/api';
import { buildMetadata } from '@/lib/seo';
import { ArticlePage } from '@/components/ArticleViews';

type P = { params: Promise<{ slug: string }> };
const find = async (slug: string) => (await safe(getStories()))?.find((s) => s.slug === slug) ?? null;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params; const s = await find(slug);
  if (!s) return buildMetadata({ title: 'Story not found', description: 'This story is not available.', path: `/stories/${slug}`, noindex: true });
  return buildMetadata({ title: s.title, description: s.excerpt, path: `/stories/${slug}`, image: s.coverImageUrl, type: 'article' });
}
export default async function StoryPage({ params }: P) {
  const { slug } = await params; const s = await find(slug);
  if (!s) notFound();
  return <ArticlePage base="stories" label="Impact stories" a={s} />;
}
