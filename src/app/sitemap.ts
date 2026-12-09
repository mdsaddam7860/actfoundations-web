import type { MetadataRoute } from 'next';
import { getCauses, getGuides, getStories, safe } from '@/lib/api';
import { SITE } from '@/lib/seo';
export const revalidate = 3600;

const STATIC = ['', '/appeals', '/qurbani-in-india', '/aqiqah-in-india', '/zakat-in-india', '/ramadan-in-india', '/water-wells-india', '/orphan-sponsorship-india', '/stories', '/guides', '/transparency', '/track', '/fundraise/new'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [causes, stories, guides] = await Promise.all([safe(getCauses()), safe(getStories()), safe(getGuides())]);
  const map = new Map<string, MetadataRoute.Sitemap[number]>();
  const add = (path: string, priority: number, lastModified?: string | null) =>
    map.set(path, { url: `${SITE}${path}`, changeFrequency: 'weekly', priority, ...(lastModified && { lastModified: new Date(lastModified) }) });
  STATIC.forEach((p) => add(p, p === '' ? 1 : 0.8));
  causes?.causes.forEach((c) => add(`/${c.slug}`, 0.8));
  stories?.forEach((s) => add(`/stories/${s.slug}`, 0.6, s.publishedAt));
  guides?.forEach((g) => add(`/guides/${g.slug}`, 0.6, g.updatedAt ?? g.publishedAt));
  return [...map.values()];
}
