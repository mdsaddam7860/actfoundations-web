import Link from 'next/link';
export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-sand-2">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm text-slate-warm md:grid-cols-3">
        <div>
          <p className="font-display text-xl font-bold text-forest">Act Foundations</p>
          <p className="mt-2 max-w-xs">Islamic humanitarian relief in India, delivered directly by our field teams.</p>
        </div>
        <ul className="space-y-2">
          <li><Link href="/transparency" className="hover:underline">Transparency and FCRA disclosures</Link></li>
          <li><Link href="/stories" className="hover:underline">Impact stories</Link></li>
          <li><Link href="/guides" className="hover:underline">Guides</Link></li>
          <li><Link href="/track" className="hover:underline">Track your donation</Link></li>
          <li><Link href="/fundraise/new" className="hover:underline">Start a fundraiser</Link></li>
          <li><Link href="/portal" className="hover:underline">Donor portal</Link></li>
        </ul>
        <p>Receipts are issued for every donation. Foreign contributions are reported under FCRA.</p>
      </div>
    </footer>
  );
}
