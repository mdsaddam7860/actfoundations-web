import type { Metadata } from 'next';
import { getStories, safe } from '@/lib/api';
import { buildMetadata } from '@/lib/seo';
import { ArticleList } from '@/components/ArticleViews';

export const metadata: Metadata = buildMetadata({ title: 'Impact stories from India', description: 'Field reports from our teams: wells dug, families fed and sacrifices distributed across India.', path: '/stories' });

export default async function StoriesPage() {
  const stories = await safe(getStories());
  return <ArticleList heading="Impact stories" intro="Field reports from our teams across India, each tied to real distributions." base="stories" items={stories} emptyText="New stories are being prepared. Check back soon." />;
}
