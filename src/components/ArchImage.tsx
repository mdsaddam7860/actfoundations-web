'use client';
import Image from 'next/image';
import { useState } from 'react';

/** Arched/oval photo mask with a thin gold keyline and a clean fallback when media is missing or fails. */
export function ArchImage({ src, alt, shape = 'arch', priority = false, className = '', sizes = '(min-width:1024px) 40vw, 90vw' }: {
  src?: string | null; alt: string; shape?: 'arch' | 'oval'; priority?: boolean; className?: string; sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  const mask = shape === 'arch' ? 'arch' : 'oval';
  return (
    <div className={`${mask} border border-gold/70 p-1.5 ${className}`}>
      <div className={`${mask} relative h-full w-full overflow-hidden bg-sand-2`} style={shape === 'arch' ? { borderRadius: '9999px 9999px 0.5rem 0.5rem' } : undefined}>
        {src && !failed ? (
          <Image src={src} alt={alt} fill sizes={sizes} priority={priority} onError={() => setFailed(true)} className="object-cover" />
        ) : (
          <div role="img" aria-label={alt} className="flex h-full w-full items-end justify-center bg-gradient-to-b from-sand-2 to-[#E6DCC8]">
            <svg viewBox="0 0 120 120" className="mb-8 h-20 w-20 text-forest/25" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 110V55a40 40 0 0 1 80 0v55M38 110V58a22 22 0 0 1 44 0v52" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
