import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TrackClient } from '@/components/TrackClient';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({ title: 'Track your donation and proof', description: 'Enter your reference to see where your donation is and view photo or video proof.', path: '/track' });
export default function TrackPage() {
  return <div className="mx-auto max-w-3xl px-4 py-14"><h1 className="text-5xl font-semibold">Track your donation</h1><Suspense><TrackClient /></Suspense></div>;
}
