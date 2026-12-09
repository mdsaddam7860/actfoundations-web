import type { Metadata } from 'next';
import { Newsreader, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { CartProvider } from '@/lib/cart';
import { SiteHeader } from '@/components/SiteHeader';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { ConsentBanner } from '@/components/ConsentBanner';
import { MetaPixel } from '@/components/MetaPixel';
import { AttributionCapture } from '@/components/AttributionCapture';

const display = Newsreader({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const body = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://actfoundations.org';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Act Foundations | Islamic charity in India', template: '%s | Act Foundations' },
  description: 'Give Zakat, Sadaqah and Qurbani in India with named Dua and photo or video proof delivered to you.',
  openGraph: { type: 'website', siteName: 'Act Foundations', url: SITE },
  twitter: { card: 'summary_large_image' },
};

// Add registration numbers / sameAs links here once confirmed; do not invent identifiers.
const orgJsonLd = {
  '@context': 'https://schema.org', '@type': 'NGO', name: 'Act Foundations', url: SITE,
  areaServed: 'IN', description: 'Islamic humanitarian and charitable organization operating in India.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
        <CartProvider initialCurrency="USD">
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:p-3">Skip to content</a>
          <SiteHeader />
          <main id="main">{children}</main>
          <Footer />
          <CartDrawer />
          <AttributionCapture />
          <MetaPixel />
          <ConsentBanner />
        </CartProvider>
      </body>
    </html>
  );
}
