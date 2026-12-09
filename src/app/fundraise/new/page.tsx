import type { Metadata } from 'next';
import { NewFundraiserForm } from '@/components/NewFundraiserForm';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({ title: 'Start a fundraiser', description: 'Create a family or memorial fundraiser page and share it with the people who want to give.', path: '/fundraise/new' });
export default function Page() {
  return <div className="mx-auto max-w-2xl px-4 py-14"><h1 className="text-5xl font-semibold">Start a fundraiser</h1>
    <p className="mt-4 text-lg text-slate-warm">Raise funds with family and friends for a cause, or in memory of someone you love.</p><NewFundraiserForm /></div>;
}
