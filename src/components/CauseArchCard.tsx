import Link from 'next/link';
import type { CauseDTO } from '@/lib/types';
import { ArchImage } from './ArchImage';
import { PriceFrom } from './PriceFrom';
import { SlotStatus } from './SlotStatus';

/** Campaign card: arched hero image (arch emblem when there is none), title, subtitle or description, live "From" price. */
export function CauseArchCard({ cause, priority = false }: { cause: CauseDTO; priority?: boolean }) {
  const where = cause.targetIndianState ? ` in ${cause.targetIndianState}, India` : ' in India';
  return (
    <Link href={`/${cause.slug}`} className="card group flex h-full flex-col overflow-hidden p-4 transition-shadow hover:shadow-md">
      <ArchImage src={cause.heroImageUrl} alt={`${cause.title}${where}`} priority={priority} className="aspect-[5/6] w-full" sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 92vw" />
      <div className="flex flex-1 flex-col px-1 pb-1 pt-4">
        <h3 className="text-2xl font-semibold leading-snug">{cause.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-warm">{cause.subtitle || cause.description}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <PriceFrom tiers={cause.tiers} />
          <SlotStatus cause={cause} />
        </div>
      </div>
    </Link>
  );
}
