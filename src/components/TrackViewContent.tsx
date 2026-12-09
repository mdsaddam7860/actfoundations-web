'use client';
import { useEffect } from 'react';
import { useConsent } from '@/lib/consent';
import { generateMetaEventId, track } from '@/lib/tracking';

export function TrackViewContent({ id, name, category }: { id: string; name: string; category?: string }) {
  const consent = useConsent();
  useEffect(() => {
    if (consent !== 'granted') return;
    // Small delay lets MetaPixel finish bootstrapping after consent.
    const t = setTimeout(() => track('ViewContent', { content_ids: [id], content_name: name, content_category: category, content_type: 'product' }, generateMetaEventId('act')), 600);
    return () => clearTimeout(t);
  }, [consent, id, name, category]);
  return null;
}
