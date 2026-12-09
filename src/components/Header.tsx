'use client';
import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { CURRENCIES, type Currency } from '@/lib/types';

export interface NavItem { href: string; label: string }

// Static utility links stay regardless of what the Admin panel configures.
const UTILITY: NavItem[] = [
  { href: '/zakat-in-india', label: 'Zakat Calculator' },
  { href: '/stories', label: 'Stories' },
  { href: '/transparency', label: 'Transparency' },
];

export function Header({ tagLinks }: { tagLinks: NavItem[] }) {
  const { currency, setCurrency, count, setOpen } = useCart();
  const nav = [...tagLinks, ...UTILITY];
  const selector = (
    <select aria-label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}
      className="num h-10 rounded-full border border-forest/25 bg-transparent px-3 text-sm font-medium text-forest">
      {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
    </select>
  );
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-sand/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-5 px-4 py-3">
        <Link href="/" className="font-display text-2xl font-bold text-forest">Act Foundations</Link>
        <nav aria-label="Main" className="ml-4 hidden items-center gap-5 text-[15px] text-ink-2 xl:flex">
          {nav.map((n) => <Link key={n.href + n.label} href={n.href} className="hover:text-forest-700">{n.label}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden sm:block">{selector}</span>
          <Link href="/track" className="hidden px-2 text-sm font-medium text-forest hover:underline md:block">Track proof</Link>
          <Link href="/portal" className="hidden px-2 text-sm font-medium text-forest hover:underline lg:block">Donor portal</Link>
          <button onClick={() => setOpen(true)} className="btn-quiet relative !px-4" aria-label={`Open donation cart, ${count} items`}>
            Cart<span className="num ml-2 rounded-full bg-gold px-2 text-xs text-ink">{count}</span>
          </button>
          <Link href="/appeals" className="btn-donate hidden sm:inline-flex">Donate Now</Link>
          <details className="relative xl:hidden">
            <summary className="btn-quiet cursor-pointer list-none !px-4">Menu</summary>
            <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-line bg-white p-4 shadow-lg">
              <ul className="space-y-3 text-[15px]">
                {nav.map((n) => <li key={n.href + n.label}><Link href={n.href}>{n.label}</Link></li>)}
                <li><Link href="/track">Track proof</Link></li>
                <li><Link href="/portal">Donor portal</Link></li>
              </ul>
              <div className="mt-4 flex items-center gap-2 sm:hidden">{selector}<Link href="/appeals" className="btn-donate flex-1">Donate Now</Link></div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
