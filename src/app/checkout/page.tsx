import type { Metadata } from 'next';
import { CheckoutClient } from '@/components/CheckoutClient';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({ title: 'Checkout', description: 'Complete your donation to Act Foundations.', path: '/checkout', noindex: true });

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="mb-8 text-5xl font-semibold">Complete your donation</h1>
      <CheckoutClient />
    </div>
  );
}
