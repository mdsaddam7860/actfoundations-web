import type { Metadata } from 'next';
import { getGuides, safe } from '@/lib/api';
import { buildMetadata } from '@/lib/seo';
import { ArticleList } from '@/components/ArticleViews';

export const metadata: Metadata = buildMetadata({ title: 'Guides to Zakat, Qurbani and Aqiqah', description: 'Plain-language guides to giving Zakat, Qurbani, Aqiqah and Sadaqah, and how your donation reaches India.', path: '/guides' });

export default async function GuidesPage() {
  const guides = await safe(getGuides());
  return <ArticleList heading="Guides" intro="Plain-language answers on Zakat, Qurbani, Aqiqah and how giving to India works." base="guides" items={guides} emptyText="Guides are being prepared. Check back soon." />;
}
