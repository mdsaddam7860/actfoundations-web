import type { Metadata } from 'next';
import { getCauses, getPage, getStories, safe } from '@/lib/api';
import { FALLBACK_HOME } from '@/lib/fallback';
import { BlockRenderer } from '@/components/BlockRenderer';
import { ProofGallery } from '@/components/ProofGallery';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const page = await safe(getPage('home'));
  const title = page?.seoTitle ?? 'Zakat, Sadaqah and Qurbani in India';
  const description = page?.seoDescription ?? 'Give to families in India with named Dua and photo or video proof of every distribution.';
  return buildMetadata({ title, description, path: '/' });
}

export default async function Home() {
  const [page, causes, stories] = await Promise.all([safe(getPage('home')), safe(getCauses()), safe(getStories())]);
  const blocks = page?.blocks?.length ? page.blocks : FALLBACK_HOME;
  const sorted = [...blocks].sort((a, b) => a.order - b.order);
  // Proof gallery sits after the first CAUSE_GRID so donors see where to give, then evidence.
  const idx = sorted.findIndex((b) => b.type === 'CAUSE_GRID');
  const cut = idx === -1 ? sorted.length : idx + 1;
  const head = sorted.slice(0, cut);
  const tail = sorted.slice(cut);
  return (
    <>
      <BlockRenderer blocks={head} causes={causes?.causes ?? []} />
      <ProofGallery stories={stories} />
      <BlockRenderer blocks={tail} causes={causes?.causes ?? []} />
    </>
  );
}
