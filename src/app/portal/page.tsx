import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PortalClient } from '@/components/PortalClient';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({ title: 'Donor portal', description: 'Sign in to see your donations, receipts, statements and proof.', path: '/portal', noindex: true });
export default function PortalPage() {
  return <div className="mx-auto max-w-3xl px-4 py-14"><h1 className="text-5xl font-semibold">Donor portal</h1><Suspense><PortalClient /></Suspense></div>;
}
