import Link from 'next/link';
import { ArchImage } from './ArchImage';
import type { ImpactStoryDTO } from '@/lib/types';

export function VerifiedBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-gold bg-gold/15 px-3 py-1 text-xs font-semibold text-gold-deep">
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m3 8.5 3 3 7-7" /></svg>
      Verified Distribution
    </span>
  );
}

export function ProofGallery({ stories }: { stories: ImpactStoryDTO[] | null }) {
  const [lead, ...rest] = stories ?? [];
  return (
    <section id="proof" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20">
      <div className="max-w-2xl">
        <h2 className="text-4xl font-semibold md:text-5xl">See where your giving went</h2>
        <p className="mt-3 text-lg text-slate-warm">Our field teams document every distribution in India. Donors who give with a phone number receive their own photo or video on WhatsApp.</p>
      </div>

      {!lead ? (
        <div className="card mt-10 p-8 text-slate-warm">New distribution reports are being prepared. Already donated? <Link href="/track" className="font-semibold text-forest underline">Track your proof</Link>.</div>
      ) : (
        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <article>
            <ArchImage src={lead.coverImageUrl} alt={`${lead.title}${lead.title.includes(lead.indianState) ? '' : `, ${lead.indianState}`}, India`} className="mx-auto aspect-[4/5] w-full max-w-sm" />
            <div className="mt-5 max-w-sm">
              <VerifiedBadge />
              <h3 className="mt-3 text-2xl font-semibold"><Link href={`/stories/${lead.slug}`} className="hover:underline">{lead.title}</Link></h3>
              <p className="mt-1 text-sm font-medium text-forest-700">{lead.indianState}, India</p>
              <p className="mt-2 text-slate-warm">{lead.excerpt}</p>
            </div>
          </article>
          <div className="grid content-start gap-5 sm:grid-cols-2">
            {rest.slice(0, 4).map((s) => (
              <article key={s.id} className="card overflow-hidden">
                <div className="relative aspect-[4/3]">
                  <ArchImage src={s.coverImageUrl} alt={`${s.title}${s.title.includes(s.indianState) ? '' : `, ${s.indianState}`}, India`} className="h-full w-full !rounded-none !border-0 !p-0" sizes="(min-width:1024px) 25vw, 90vw" />
                </div>
                <div className="p-5">
                  <VerifiedBadge />
                  <h3 className="mt-3 text-xl font-semibold leading-snug"><Link href={`/stories/${s.slug}`} className="hover:underline">{s.title}</Link></h3>
                  <p className="mt-1 text-sm font-medium text-forest-700">{s.indianState}, India</p>
                </div>
              </article>
            ))}
            <Link href="/track" className="card flex flex-col justify-between bg-forest p-6 text-sand sm:col-span-2">
              <span className="font-display text-2xl font-semibold text-sand">Donated already? Follow your own proof.</span>
              <span className="mt-4 text-sm text-sand/80">Enter your reference to see the district, date and media for each item you gave.</span>
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
